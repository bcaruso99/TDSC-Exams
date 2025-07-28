import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Users, MapPin, CheckCircle2 } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-white">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <div className="flex justify-center mb-8">
            <img 
              src="https://static.wixstatic.com/media/5c0b29_466797e394f94b82a737a908892bd7b2~mv2.png/v1/fill/w_120,h_120,al_c,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/black%20white%20simple%20Talk%20Logo%20(7)%20(1)_edi.png"
              alt="The Dance School Company Logo"
              className="h-24 w-24"
            />
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-2">
            The Dance School Company
          </h1>
          <h2 className="text-2xl md:text-3xl font-semibold text-primary-700 mb-6">
            Exam Management
          </h2>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Professional dance qualification booking and timetable management system for UK-based dance schools. 
            Create multi-day examination schedules, manage students, and streamline your TDSC exam process.
          </p>
          <Button 
            size="lg" 
            className="text-lg px-8 py-3"
            onClick={() => window.location.href = "/api/login"}
            data-testid="button-login"
          >
            Get Started
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          <Card className="text-center">
            <CardHeader>
              <Calendar className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle>Timetable Builder</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Create comprehensive examination schedules with drag-and-drop functionality.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <Users className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle>Student Management</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Organize students by qualifications, levels, and dance genres.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <MapPin className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle>Venue Coordination</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Manage multiple venues and optimize space utilization.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <CheckCircle2 className="h-12 w-12 text-primary mx-auto mb-4" />
              <CardTitle>Approval Workflow</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Streamlined approval process with dance board integration.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">
            Trusted by Dance Schools Worldwide
          </h2>
          <p className="text-gray-600 mb-8 max-w-3xl mx-auto">
            Join hundreds of dance schools using DanceExam Pro to manage their qualification 
            examinations efficiently and professionally.
          </p>
        </div>
      </div>
    </div>
  );
}
