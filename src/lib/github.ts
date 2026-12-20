import { ProjectItem } from "@/types/portfolio";
import { projectCovers } from "./project-covers";
import { getCaseStudy } from "./showcase";
import { readStore } from "./storage";

interface GitHubRepoApi {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  homepage: string | null;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics?: string[];
  updated_at: string;
  fork: boolean;
  archived: boolean;
}

function inferCategory(repo: GitHubRepoApi): ProjectItem["category"] {
  const text = `${repo.name} ${repo.description || ""} ${(repo.topics || []).join(" ")}`.toLowerCase();
  if (
    /(ai|ml|llm|neural|deep|vision|nlp|pandas|model|rag|agent|structurex|structure-x|faiss|eda|predictive|astra|synaptix|safeguardai|traffiq|sentinel)/.test(
      text
    )
  ) {
    return "AI/ML";
  }
  if (/(sec|hack|auth|crypto|cyber|pentest|vuln|firewall|obsidian)/.test(text)) {
    return "Security";
  }
  if (/(dsa|algo|leetcode|cpp|c\+\+|compiler|os|system|tree|graph|bot)/.test(text)) {
    return "Systems & DSA";
  }
  if (/(next|react|web|api|node|express|mongo|tailwind|portfolio|app|fullstack|campus|study|civic|career|vitalis|eco|voluntrix|pransetu)/.test(text)) {
    return "Full-Stack";
  }
  return "Other";
}

function formatRepoTitle(name: string): string {
  return name
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

async function fetchGitHubReposFromHtml(username: string): Promise<GitHubRepoApi[]> {
  const collected: GitHubRepoApi[] = [];
  const seen = new Set<string>();

  for (let page = 1; page <= 4; page++) {
    try {
      const res = await fetch(
        `https://github.com/${encodeURIComponent(username)}?page=${page}&tab=repositories`,
        {
          headers: { "User-Agent": "nirmalya-portfolio-app" },
          next: { revalidate: 900 },
        }
      );
      if (!res.ok) break;
      const html = await res.text();
      const blocks = html.split('<li class="col-12 d-flex flex-justify-between');
      if (blocks.length <= 1) break;

      let addedThisPage = 0;
      for (let i = 1; i < blocks.length; i++) {
        const block = blocks[i];
        const nameMatch = block.match(
          new RegExp(`href="/${username}/([^"/?#]+)"\\s+itemprop="name codeRepository"`, "i")
        );
        if (!nameMatch) continue;
        const name = nameMatch[1];
        if (seen.has(name)) continue;
        seen.add(name);
        addedThisPage += 1;

        const descMatch = block.match(/itemprop="description"[^>]*>([\s\S]*?)<\/p>/i);
        const langMatch = block.match(/itemprop="programmingLanguage"[^>]*>([^<]+)<\/span>/i);

        collected.push({
          id: Array.from(name).reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7) >>> 0,
          name,
          full_name: `${username}/${name}`,
          html_url: `https://github.com/${username}/${name}`,
          homepage: null,
          description: descMatch
            ? descMatch[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
            : null,
          language: langMatch ? langMatch[1].trim() : null,
          stargazers_count: 0,
          forks_count: 0,
          topics: [],
          updated_at: new Date().toISOString(),
          fork: false,
          archived: false,
        });
      }
      if (addedThisPage === 0) break;
    } catch {
      break;
    }
  }

  return collected;
}

export async function fetchGitHubRepos(username: string): Promise<GitHubRepoApi[]> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "nirmalya-portfolio-app",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const allRepos: GitHubRepoApi[] = [];
  let page = 1;
  let rateLimited = false;

  while (page <= 5) {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}&sort=updated`,
      { headers, next: { revalidate: 900 } }
    );
    if (res.status === 403 || res.status === 429) {
      rateLimited = true;
      break;
    }
    if (!res.ok) break;
    const batch = (await res.json()) as GitHubRepoApi[];
    if (!Array.isArray(batch) || batch.length === 0) break;
    allRepos.push(...batch);
    if (batch.length < 100) break;
    page += 1;
  }

  if (rateLimited && allRepos.length === 0) {
    return fetchGitHubReposFromHtml(username);
  }

  return allRepos;
}

export async function getAllMergedProjects(
  includeHidden = false,
  snapshot?: Awaited<ReturnType<typeof readStore>>,
  repositories?: ReturnType<typeof fetchGitHubRepos>,
): Promise<ProjectItem[]> {
  const store = snapshot ?? await readStore();
  const username = store.content.contact.githubUsername || "nirmalya-ghosh";

  let repos: GitHubRepoApi[] = [];
  try {
    repos = await (repositories ?? fetchGitHubRepos(username));
  } catch {
    repos = [];
  }

  const githubProjects: ProjectItem[] = repos.map((repo) => {
    const key = `gh-${repo.id}`;
    const override = store.githubOverrides[key] || store.githubOverrides[repo.name] || {};
    const slug = repo.name.toLowerCase();
    const emergency = slug === "pransetu" ? getCaseStudy(slug) : undefined;
    const inferredTags = [
      ...(repo.language ? [repo.language] : []),
      ...(repo.topics || []).slice(0, 5),
    ];

    return {
      id: key,
      slug,
      title: override.title || formatRepoTitle(repo.name),
      tagline:
        override.tagline || emergency?.summary ||
        repo.description ||
        `${repo.language || "Software"} repository from github.com/${username}`,
      description:
        override.description || emergency?.summary ||
        repo.description ||
        `Open-source repository (${repo.full_name}) built with ${repo.language || "modern tooling"}.`,
      bannerImage: override.bannerImage || projectCovers[repo.name.toLowerCase()],
      architecture: override.architecture,
      category: override.category || inferCategory(repo),
      techStack:
        override.techStack && override.techStack.length > 0
          ? override.techStack
          : emergency?.stack ?? (inferredTags.length > 0
            ? inferredTags
            : ["GitHub"]),
      githubUrl: override.githubUrl || repo.html_url,
      liveUrl: override.liveUrl ?? (repo.homepage || undefined),
      featured: override.featured ?? (slug === "pransetu" || (repo.stargazers_count > 0 && slug !== "helioscope")),
      hidden: override.hidden ?? false,
      source: "github",
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      language: repo.language,
      updatedAt: repo.updated_at,
      metrics: override.metrics,
    };
  });

  const customSlugs = new Set(store.customProjects.map((p) => p.slug.toLowerCase()));
  const customRepoUrls = new Set(store.customProjects.map((project) => project.githubUrl?.toLowerCase().replace(/\/$/, "")));
  const dedupedGithub = githubProjects.filter((project) => !customSlugs.has(project.slug.toLowerCase()) &&
    !customRepoUrls.has(project.githubUrl?.toLowerCase().replace(/\/$/, "")));

  const custom = store.customProjects.map(project => ({
    ...project,
    bannerImage: project.bannerImage || projectCovers[project.slug.toLowerCase()],
  }));
  // Exclude the retired submission from cached GitHub results as well.
  const combined = [...custom, ...dedupedGithub].filter(
    project => project.slug.toLowerCase() !== "structurex_echelon_2026_teamdecoders"
  );
  return includeHidden ? combined : combined.filter((p) => !p.hidden);
}
