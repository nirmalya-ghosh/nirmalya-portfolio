export const notes = [
  {
    id:"offline", title:"When an SOS leaves the phone", tag:"Android · PRANSETU",
    question:"What can the app honestly tell someone when the network disappears?",
    stages:["Save locally","Retry same ID","Server receipt","Operator acknowledgment"],
    text:"When someone taps SOS in a dead zone, the first useful result is a durable local copy. PRANSETU assigns an identifier before transmission. Room keeps the request on the device and a sync worker can retry it when a network path becomes available.",
    lesson:"I would test the boundary between server receipt and acknowledgment by interrupting the connection after the server writes the request. A retry should refer to the original ID. The operator should see one request, and the phone should keep showing the last confirmed state.",
    href:"/projects/pransetu", label:"Simulate a network interruption"
  },
  {
    id:"risk", title:"Why a bridge risk score needs a breakdown", tag:"Explainable ML · StructureX",
    question:"What can an engineer learn from a score of 11.6?",
    stages:["Simulated readings","Three models","Four contributions","Risk score"],
    text:"In the baseline scenario the anomaly signal contributes 3.6 points, failure probability 3, environmental risk 3 and degradation 2. Their sum is 11.6. An operator can compare the bars after switching to a sensor anomaly and see which contribution changed most.",
    lesson:"The calculation explains the weighting rule. Explaining why a model produced a particular estimate requires a separate analysis of its inputs. I would validate both layers against inspected structures before considering operational use.",
    href:"/projects/structure-x#walkthrough", label:"Compare risk scenarios"
  },
  {
    id:"budget", title:"Two approvals, one remaining balance", tag:"Concurrency · AWS GLITCH",
    question:"Can two reviewers spend ₹4,000 from a ₹3,000 balance?",
    stages:["Read balance","Review claim","Conditional write","Refresh on conflict"],
    text:"In the demo, two ₹2,000 claims compete for ₹3,000. Both reviewers can initially see enough money. Checking the amount only when the page loads leaves an interval in which both approvals appear valid.",
    lesson:"The DynamoDB transaction checks the budget version at commit time. After one successful approval the remaining balance is ₹1,000. A stale request receives a conflict and must reload. The test should also inspect the audit trail for duplicate entries.",
    href:"/projects/aws_glitch",label:"Inspect the transaction flow"
  },
  {
    id:"sky", title:"Finding motion in a crowded sky", tag:"Computer vision · ASTRA-X",
    question:"Why can the same detector have different precision at the same recall?",
    stages:["FITS background","Inject sources","Match detections","Count errors"],
    text:"The published Fusion benchmark recovered 60 of 62 injected detections on both the NorthWest clutter and SouthEast nebula fields. Both runs reached 96.77% recall. False positives rose from one to five, reducing precision from 98.36% to 92.31% and F1 from 97.56% to 94.49%.",
    lesson:"For a reviewer, those four extra candidates mean more work even when recall stays fixed. The experiment uses synthetic moving sources on survey imagery. Real asteroid confirmation requires separate observations and validation.",
    href:"https://github.com/nirmalya-ghosh/ASTRA-X/blob/main/frontend/src/app/benchmarks/results.json",label:"Inspect the raw benchmark"
  },
  {
    id:"disclosure",title:"What belongs in a public security write-up?",tag:"Responsible disclosure",
    question:"How much detail helps a recruiter verify a report without exposing a system?",
    stages:["Confirm scope","Report privately","Retain acknowledgment","Publish permitted evidence"],
    text:"NASA’s Office of the Chief Information Officer recognized my responsible reporting in June 2026. For a public portfolio, the letter gives readers a way to check the recognition while keeping technical details in the designated reporting channel.",
    lesson:"I distinguish recognition from a claim about severity, impact or remediation. I leave affected endpoints, reproduction steps and private correspondence out of the public record.",
    href:"/achievements#recognition",label:"Read the recognition letter"
  },
  {
    id:"recovery",title:"Testing the uncomfortable parts of a retry",tag:"Reliability · Distributed systems",
    question:"What happens if the application stops halfway through a request?",
    stages:["Queue","Force interruption","Restart","Reconcile"],
    text:"I use three interruption points to reason about reliability. Stop before the first send, after the server accepts the request and before the client receives the response. Each point leaves a different combination of local and remote records.",
    lesson:"For each test, compare the identifier, queue depth and stored status before and after restart. Look for lost work and duplicate records. Measure time to confirmation separately from time spent offline so that a long outage does not hide a slow retry.",
    href:"https://github.com/nirmalya-ghosh/PRANSETU/blob/main/docs/sos-protocol.md",label:"Read the SOS protocol"
  }
];