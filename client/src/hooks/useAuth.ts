import { useQuery } from "@tanstack/react-query";
import type { User, School } from "@shared/schema";

interface UserWithSchool extends User {
  school?: School | null;
  roles?: string[];
}

export function useAuth() {
  const { data: user, isLoading } = useQuery<UserWithSchool | null>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    hasSchool: !!user?.school,
  };
}
