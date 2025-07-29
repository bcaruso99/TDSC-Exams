import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Link, useLocation } from "wouter";
import { Calendar, Users, MapPin, Home, ChevronDown, GraduationCap, Building2, UserCog, UserCheck, CreditCard } from "lucide-react";

export default function Navigation() {
  const { user } = useAuth();
  const [location] = useLocation();

  const navItems = user?.role === "system_admin" ? [
    { href: "/", label: "Admin Dashboard", icon: Home },
    { href: "/qualifications", label: "Qualification Management", icon: GraduationCap },
    { href: "/schools", label: "School Management", icon: Building2 },
    { href: "/users", label: "User Management", icon: UserCog },
    { href: "/examiner-management", label: "Examiner Management", icon: UserCheck },
    { href: "/payment-management", label: "Payment Management", icon: CreditCard },
    { href: "/timetables", label: "All Timetables", icon: Calendar },
  ] : [
    { href: "/", label: "Dashboard", icon: Home },
    { href: "/timetables", label: "Timetables", icon: Calendar },
    { href: "/students", label: "Students", icon: Users },
    { href: "/venues", label: "Venues", icon: MapPin },
  ];

  const isActive = (href: string) => {
    if (href === "/") {
      return location === "/";
    }
    return location.startsWith(href);
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200" data-testid="navigation">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Link href="/">
                <div className="flex items-center space-x-3" data-testid="link-logo">
                  <img 
                    src="https://static.wixstatic.com/media/5c0b29_63f09144a3a24b0ba55f478679a203a8~mv2.png/v1/fill/w_32,h_32,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Logo%20(1).png"
                    alt="The Dance School Company Logo"
                    className="h-8 w-8 object-contain"
                  />
                  <div>
                    <h1 className="text-lg font-bold text-primary-700">
                      {user?.school?.name ? user.school.name : "The Dance School Company"}
                    </h1>
                    <p className="text-xs text-gray-600 -mt-1">
                      Exam Management
                    </p>
                  </div>
                </div>
              </Link>
            </div>
            <div className="hidden md:block ml-10">
              <div className="flex items-baseline space-x-4">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link key={item.href} href={item.href}>
                      <button
                        className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                          isActive(item.href)
                            ? "text-primary-700 bg-primary-50"
                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                        }`}
                        data-testid={`nav-${item.label.toLowerCase()}`}
                      >
                        <Icon className="h-4 w-4 mr-2" />
                        {item.label}
                      </button>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center space-x-2" data-testid="button-user-menu">
                  {user?.profileImageUrl ? (
                    <img 
                      src={user.profileImageUrl} 
                      alt="Profile" 
                      className="w-8 h-8 rounded-full object-cover"
                      data-testid="img-profile"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                      <span className="text-primary-700 text-sm font-medium">
                        {user?.firstName?.[0] || user?.email?.[0] || "U"}
                      </span>
                    </div>
                  )}
                  <ChevronDown className="h-4 w-4 text-gray-400" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5 text-sm text-gray-900 border-b border-gray-100">
                  <div className="font-medium" data-testid="text-user-name">
                    {user?.firstName && user?.lastName 
                      ? `${user.firstName} ${user.lastName}`
                      : user?.email
                    }
                  </div>
                  {user?.email && (
                    <div className="text-gray-500 text-xs" data-testid="text-user-email">
                      {user.email}
                    </div>
                  )}
                </div>
                <DropdownMenuItem asChild>
                  <a 
                    href="/api/logout" 
                    className="w-full text-left cursor-pointer"
                    data-testid="link-logout"
                  >
                    Sign out
                  </a>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Mobile menu */}
        <div className="md:hidden pb-3 border-t border-gray-200 mt-3">
          <div className="flex flex-wrap gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href}>
                  <button
                    className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive(item.href)
                        ? "text-primary-700 bg-primary-50"
                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                    }`}
                    data-testid={`nav-mobile-${item.label.toLowerCase()}`}
                  >
                    <Icon className="h-4 w-4 mr-2" />
                    {item.label}
                  </button>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
