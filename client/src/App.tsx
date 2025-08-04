import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import AdminDashboard from "@/pages/admin-dashboard";
import QualificationManagement from "@/pages/fee-management";
import QualificationAttributes from "@/pages/qualification-attributes";
import BankDetails from "@/pages/bank-details";
import SchoolManagement from "@/pages/school-management";
import UserManagement from "@/pages/user-management";
import ExaminerManagement from "@/pages/examiner-management";
import ExaminerAdmin from "@/pages/examiner-admin";
import ExaminerRates from "@/pages/examiner-rates";
import ExaminerDashboard from "@/pages/examiner-dashboard";
import ExaminerTimetableView from "@/pages/examiner-timetable-view";
import Timetables from "@/pages/timetables";
import TimetableBuilder from "@/pages/timetable-builder";
import TimetablePreview from "@/pages/timetable-preview";
import TimetablePayments from "@/pages/timetable-payments";
import PaymentManagement from "@/pages/payment-management";
import SystemSettings from "@/pages/system-settings";
import Students from "@/pages/students";
import StudentPreview from "@/pages/student-preview";
import Venues from "@/pages/venues";
import MarkschemeManagement from "@/pages/markscheme-management";
import ExaminerMarking from "@/pages/examiner-marking";
import ResultVerification from "@/pages/result-verification";
import AdminStudents from "@/pages/admin-students";
import Navigation from "@/components/navigation";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Switch>
      {!isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          {user?.role === "system_admin" ? (
            <>
              <Route path="/" component={AdminDashboard} />
              <Route path="/admin" component={AdminDashboard} />
              <Route path="/qualifications" component={QualificationManagement} />
              <Route path="/qualification-attributes" component={QualificationAttributes} />
              <Route path="/bank-details" component={BankDetails} />
              <Route path="/schools" component={SchoolManagement} />
              <Route path="/users" component={UserManagement} />
              <Route path="/examiner-management" component={ExaminerManagement} />
              <Route path="/examiner-admin" component={ExaminerAdmin} />
              <Route path="/examiner-rates" component={ExaminerRates} />
              <Route path="/examiner-dashboard" component={ExaminerDashboard} />
              <Route path="/examiner/timetables/:id" component={ExaminerTimetableView} />
              <Route path="/payment-management" component={PaymentManagement} />
              <Route path="/system-settings" component={SystemSettings} />
              <Route path="/timetables" component={Timetables} />
              <Route path="/timetables/:id/builder" component={TimetableBuilder} />
              <Route path="/timetables/:id/preview" component={TimetablePreview} />
              <Route path="/timetables/:id/payments" component={TimetablePayments} />
              <Route path="/students" component={Students} />
              <Route path="/students/:id" component={StudentPreview} />
              <Route path="/markschemes" component={MarkschemeManagement} />
              <Route path="/result-verification" component={ResultVerification} />
              <Route path="/admin-students" component={AdminStudents} />
              <Route path="/examiner/marking/:timetableId" component={ExaminerMarking} />
            </>
          ) : (
            <>
              <Route path="/" component={Dashboard} />
              <Route path="/timetables" component={Timetables} />
              <Route path="/timetables/:id/builder" component={TimetableBuilder} />
              <Route path="/timetables/:id/preview" component={TimetablePreview} />
              <Route path="/timetables/:id/payments" component={TimetablePayments} />
              <Route path="/students" component={Students} />
              <Route path="/students/:id" component={StudentPreview} />
              <Route path="/venues" component={Venues} />
              <Route path="/examiner-dashboard" component={ExaminerDashboard} />
              <Route path="/examiner/timetables/:id" component={ExaminerTimetableView} />
              <Route path="/examiner/marking/:timetableId" component={ExaminerMarking} />
            </>
          )}
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const { isAuthenticated } = useAuth();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        {isAuthenticated ? (
          <Navigation>
            <Router />
          </Navigation>
        ) : (
          <div className="min-h-screen bg-gray-50">
            <Router />
          </div>
        )}
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
