import Link from 'next/link';

export default function Navbar() {
  return (
    <nav className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50">
  <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
    
    {/* Logo එක Background එකත් සමඟම */}
    <Link href="/" className="flex items-center gap-2">
      <img src="/logo.png" alt="HomeRent.lk Logo" className="h-10 w-auto object-contain rounded-md" />
    </Link>

        {/* Navigation Links */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-700">
          <Link href="/" className="hover:text-emerald-600 transition-colors">මුල් පිටුව</Link>
          <Link href="/my-ads" className="hover:text-emerald-600 transition-colors">මගේ දැන්වීම්</Link>
        </div>

        {/* Post Ad Button */}
        <div>
          <Link 
            href="/post-ad" 
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm transition-colors"
          >
            + දැන්වීමක් දමන්න
          </Link>
        </div>

      </div>
    </nav>
  );
}