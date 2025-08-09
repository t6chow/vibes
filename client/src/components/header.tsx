import { Link, useLocation } from "wouter";
import { Menu, ChevronDown } from "lucide-react";
import { useLanguage } from "@/context/language-context";
import LanguageSelector from "@/components/language-selector";
import NotificationBell from "@/components/notification-bell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import dignifiLogo from "../assets/dignifi_logo.png";

export default function Header() {
  const [location] = useLocation();
  const { t } = useLanguage();

  const navItems = [
    { href: "/", label: t('dashboard'), isActive: location === "/" },
    { href: "/reminders", label: t('reminders'), isActive: location === "/reminders" },
    { href: "/resources", label: "Resources", isActive: location === "/resources" },
    { href: "/images", label: "Images", isActive: location === "/images" },
  ];

  return (
    <header className="bg-white shadow-sm border-b border-neutral-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-3">
            <img 
              src={dignifiLogo} 
              alt="Dignifi Logo" 
              className="w-8 h-8 object-contain"
            />
            <h1 className="text-xl font-semibold text-neutral-800">Reentry Navigator</h1>
          </div>
          <div className="flex items-center space-x-6">
            {/* Desktop Navigation Dropdown */}
            <nav className="hidden md:flex items-center">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center space-x-2 text-neutral-600 hover:text-neutral-800">
                    <Menu size={18} />
                    <span className="text-sm font-medium">Menu</span>
                    <ChevronDown size={14} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {navItems.map((item) => (
                    <DropdownMenuItem key={item.href} asChild>
                      <Link
                        href={item.href}
                        className={`flex items-center w-full px-2 py-2 text-sm ${
                          item.isActive
                            ? "text-primary-600 font-medium bg-primary-50"
                            : "text-neutral-700 hover:text-neutral-900"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </nav>

            {/* Mobile Navigation Dropdown */}
            <nav className="md:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="p-2">
                    <Menu size={20} className="text-neutral-600" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {navItems.map((item) => (
                    <DropdownMenuItem key={item.href} asChild>
                      <Link
                        href={item.href}
                        className={`flex items-center w-full px-2 py-2 text-sm ${
                          item.isActive
                            ? "text-primary-600 font-medium bg-primary-50"
                            : "text-neutral-700 hover:text-neutral-900"
                        }`}
                      >
                        {item.label}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </nav>

            <NotificationBell />
            <LanguageSelector />
          </div>
        </div>
      </div>
    </header>
  );
}
