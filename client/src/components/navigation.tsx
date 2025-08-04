import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Link, useLocation } from "wouter";
import { Calendar, Users, MapPin, Home, ChevronDown, ChevronRight, GraduationCap, Building2, UserCog, UserCheck, CreditCard, Menu, Settings, Landmark, ClipboardCheck, Shield, PoundSterling } from "lucide-react";

// Top Header Component
function TopHeader() {
  const { user } = useAuth();

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 h-16 flex items-center px-4" data-testid="header">
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center space-x-4">
          <SidebarTrigger className="md:hidden" />
          <div className="flex items-center space-x-3" data-testid="header-logo">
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
    </header>
  );
}

// App Sidebar Component
function AppSidebar() {
  const { user } = useAuth();
  const [location] = useLocation();
  
  // State for collapsible sections
  const [schoolSectionOpen, setSchoolSectionOpen] = useState(true);
  const [adminSectionOpen, setAdminSectionOpen] = useState(true);
  const [examinerSectionOpen, setExaminerSectionOpen] = useState(true);

  // Check if user has examiner role (either primary or additional)
  const hasExaminerRole = user?.role === "examiner" || (user?.roles && (user as any).roles.includes("examiner"));

  // Define menu items by role groups
  const schoolNavItems = [
    { href: "/", label: "Dashboard", icon: Home },
    { href: "/timetables", label: "Timetables", icon: Calendar },
    { href: "/students", label: "Students", icon: Users },
    { href: "/venues", label: "Venues", icon: MapPin },
  ];

  const systemAdminNavItems = [
    { href: "/", label: "Admin Dashboard", icon: Home },
    { href: "/qualifications", label: "Qualification Management", icon: GraduationCap },
    { href: "/markschemes", label: "Markscheme Management", icon: ClipboardCheck },
    { href: "/result-verification", label: "Result Verification", icon: Shield },
    { href: "/admin-students", label: "All Students", icon: Users },
    { href: "/qualification-attributes", label: "Qualification Attributes", icon: GraduationCap },
    { href: "/bank-details", label: "Bank Details", icon: Landmark },
    { href: "/schools", label: "School Management", icon: Building2 },
    { href: "/users", label: "User Management", icon: UserCog },
    { href: "/examiner-management", label: "User Role Management", icon: UserCheck },
    { href: "/examiner-admin", label: "Examiner Administration", icon: UserCog },
    { href: "/examiner-rates", label: "Examiner Rates", icon: PoundSterling },
    { href: "/payment-management", label: "Payment Management", icon: CreditCard },
    { href: "/system-settings", label: "System Settings", icon: Settings },
    { href: "/timetables", label: "All Timetables", icon: Calendar },
  ];

  const examinerNavItems = [
    { href: "/examiner-dashboard", label: "Examiner Dashboard", icon: ClipboardCheck },
  ];

  const isActive = (href: string) => {
    if (href === "/") {
      return location === "/";
    }
    return location.startsWith(href);
  };

  return (
    <Sidebar>
      <SidebarHeader>
        <Link href="/">
          <div className="flex items-center space-x-3 p-2" data-testid="sidebar-logo">
            <img 
              src="https://static.wixstatic.com/media/5c0b29_63f09144a3a24b0ba55f478679a203a8~mv2.png/v1/fill/w_32,h_32,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/Logo%20(1).png"
              alt="The Dance School Company Logo"
              className="h-8 w-8 object-contain"
            />
            <div className="hidden lg:block">
              <h1 className="text-sm font-bold text-primary-700">
                {user?.school?.name ? user.school.name : "TDSC"}
              </h1>
              <p className="text-xs text-gray-600 -mt-1">
                Exam Management
              </p>
            </div>
          </div>
        </Link>
      </SidebarHeader>
      
      <SidebarContent>
        {/* School Options Group - Show for school_admin and dance_board users */}
        {(user?.role === "school_admin" || user?.role === "dance_board") && (
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <Button
                variant="ghost"
                className="w-full justify-between px-2 py-1 h-auto font-medium text-left hover:bg-transparent"
                onClick={() => setSchoolSectionOpen(!schoolSectionOpen)}
                data-testid="toggle-school-section"
              >
                <span>School Options</span>
                {schoolSectionOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            </SidebarGroupLabel>
            {schoolSectionOpen && (
              <SidebarGroupContent>
                <SidebarMenu>
                  {schoolNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton 
                          asChild
                          isActive={isActive(item.href)}
                          data-testid={`sidebar-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          <Link href={item.href}>
                            <Icon className="h-4 w-4" />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            )}
          </SidebarGroup>
        )}

        {/* System Admin Options Group - Show only for system_admin users */}
        {user?.role === "system_admin" && (
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <Button
                variant="ghost"
                className="w-full justify-between px-2 py-1 h-auto font-medium text-left hover:bg-transparent"
                onClick={() => setAdminSectionOpen(!adminSectionOpen)}
                data-testid="toggle-admin-section"
              >
                <span>System Admin</span>
                {adminSectionOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            </SidebarGroupLabel>
            {adminSectionOpen && (
              <SidebarGroupContent>
                <SidebarMenu>
                  {systemAdminNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton 
                          asChild
                          isActive={isActive(item.href)}
                          data-testid={`sidebar-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          <Link href={item.href}>
                            <Icon className="h-4 w-4" />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            )}
          </SidebarGroup>
        )}

        {/* Examiner Options Group - Show for users with examiner role */}
        {hasExaminerRole && (
          <SidebarGroup>
            <SidebarGroupLabel asChild>
              <Button
                variant="ghost"
                className="w-full justify-between px-2 py-1 h-auto font-medium text-left hover:bg-transparent"
                onClick={() => setExaminerSectionOpen(!examinerSectionOpen)}
                data-testid="toggle-examiner-section"
              >
                <span>Examiner Options</span>
                {examinerSectionOpen ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            </SidebarGroupLabel>
            {examinerSectionOpen && (
              <SidebarGroupContent>
                <SidebarMenu>
                  {examinerNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton 
                          asChild
                          isActive={isActive(item.href)}
                          data-testid={`sidebar-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          <Link href={item.href}>
                            <Icon className="h-4 w-4" />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            )}
          </SidebarGroup>
        )}
      </SidebarContent>
      
      <SidebarFooter>
        <div className="p-2 text-xs text-gray-500">
          <p>© 2025 The Dance School Company</p>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

// Main Navigation Layout Component
export default function Navigation({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <div className="flex-1 flex flex-col min-h-screen">
        <TopHeader />
        <main className="flex-1 p-6 bg-gray-50">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
