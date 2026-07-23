import Link from "next/link";

export default function Nav() {
  return (
    <header className="pt-8 pb-6 flex items-end justify-between">
      <Link href="/" className="group">
        <div className="pill mb-1">apito inicial</div>
        <h1 className="h-headline text-chalk group-hover:text-floodlight transition-colors">
          Pelad<span className="text-floodlight group-hover:text-chalk">inha</span>
        </h1>
      </Link>
      <nav className="flex gap-4 pill">
        <Link href="/" className="hover:text-floodlight transition-colors">
          peladas
        </Link>
        <Link href="/ranking" className="hover:text-floodlight transition-colors">
          ranking
        </Link>
      </nav>
    </header>
  );
}
