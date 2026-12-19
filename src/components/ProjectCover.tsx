import Image from "next/image";

export function ProjectCover({ slug, eager = false }: { slug: string; eager?: boolean }) {
  const offline = slug === "pransetu";
  if (offline || slug === "aadhaarinsight-pro") {
    return (
      <svg aria-hidden="true" viewBox="0 0 800 450" className="w-full rounded-2xl">
        <rect width="800" height="450" fill={offline ? "#082b36" : "#272360"} />
        {offline ? (
          <g fill="none" stroke="#66efcc">
            {[56,100,144,188,232,276].map(r => <circle key={r} cx="673" cy="182" r={r} opacity=".27" />)}
            <path d="M42 371H290L428 314H535L673 182" strokeDasharray="9 9" strokeWidth="3" />
            {[[290,371],[535,314],[673,182]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="10" fill="#66efcc" />)}
            <circle cx="673" cy="182" r="34" strokeWidth="4" />
          </g>
        ) : (
          <g fill="#b8a4ff">
            {[42,65,47,86,97,73,115,90,132,144,196,169,226,280,255,338].map((h,i) =>
              <rect key={i} x={40+i*48} y={450-h} width="32" height={h} rx="5" opacity={i<11 ? ".25" : ".65"} />)}
            <path d="M40 386L208 340L304 360L496 235L597 245L755 67" fill="none" stroke="#8cfff2" strokeWidth="5" />
          </g>
        )}
        <g fill="white">
          <text x="44" y="79" fontSize="19" letterSpacing="4">{offline ? "OFFLINE-FIRST ANDROID" : "PUBLIC DATA ANALYTICS"}</text>
          <text x="40" y="187" fontWeight="800" fontSize={offline ? 80 : 57}>{offline ? "PRANSETU" : "AadhaarInsight Pro"}</text>
          <text x="44" y="235" fontSize="25">{offline ? "Emergency messaging" : "Enrollment forecasting"}</text>
        </g>
      </svg>
    );
  }
  return <Image src={slug === "vitalis" ? "/vitalis-wellness.png" : "/structure-x-bridge.png"}
    width={1672} height={941} alt="" loading={eager ? "eager" : "lazy"}
    sizes={eager ? "(min-width: 896px) 896px, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
    className="h-auto w-full rounded-2xl" />;
}
