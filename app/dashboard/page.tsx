import { redirect } from "next/navigation";
import { Navbar } from "@/components/shared/navbar";
import {
  DashboardClient,
  type DashboardCourseItem,
  type RecentPerformanceItem,
  type RecommendedLessonItem,
  type WeeklyActivityPoint,
} from "@/components/dashboard/dashboard-client";
import { getServerApiBaseUrl, getServerAuth } from "@/lib/auth-server";

interface ApiDashboardResponse {
  user_email: string;
  user_name: string | null;
  overall_mastery: number;
  streak_days: number;
  completed_count: number;
  mastered_concepts_count: number;
  total_concepts_count: number;
  courses: {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    difficulty: string;
    concept_count: number;
    mastery_percent: number;
  }[];
  weekly_activity: {
    day: string;
    assessments: number;
    avg_score: number;
  }[];
  recent_performance: {
    id: string;
    assessment_title: string;
    assessment_type: string;
    score: number;
    passed: boolean;
    completed_at: string;
  }[];
  recommended_lessons: {
    concept_id: string;
    concept_title: string;
    course_title: string;
    summary: string | null;
    mastery_score: number;
  }[];
}

export default async function DashboardPage() {
  const auth = await getServerAuth();
  let userEmail: string | null = auth?.email ?? null;
  let queryError: string | null = null;
  let overallMastery = 0;
  let streakDays = 0;
  let completedCount = 0;
  let masteredConceptsCount = 0;
  let totalConceptsCount = 0;
  let courses: DashboardCourseItem[] = [];
  let weeklyActivity: WeeklyActivityPoint[] = [];
  let recentPerformance: RecentPerformanceItem[] = [];
  let recommendedLessons: RecommendedLessonItem[] = [];

  if (auth) {
    try {
      const res = await fetch(`${getServerApiBaseUrl()}/api/dashboard`, {
        headers: {
          Authorization: `Bearer ${auth.token}`,
        },
        cache: "no-store",
      });

      if (res.status === 401) {
        redirect("/api/auth/logout");
      }
      if (!res.ok) {
        queryError = `Failed to load dashboard (${res.status})`;
      } else {
        const data = (await res.json()) as ApiDashboardResponse;
        userEmail = data.user_email || userEmail;
        overallMastery = data.overall_mastery;
        streakDays = data.streak_days;
        completedCount = data.completed_count;
        masteredConceptsCount = data.mastered_concepts_count;
        totalConceptsCount = data.total_concepts_count;

        courses = data.courses.map((c) => ({
          id: c.id,
          slug: c.slug,
          title: c.title,
          description: c.description,
          difficulty: c.difficulty,
          conceptCount: c.concept_count,
          masteryPercent: c.mastery_percent,
        }));

        weeklyActivity = data.weekly_activity.map((w) => ({
          day: w.day,
          assessments: w.assessments,
          avgScore: w.avg_score,
        }));

        recentPerformance = data.recent_performance.map((r) => ({
          id: r.id,
          assessmentTitle: r.assessment_title,
          assessmentType: r.assessment_type,
          score: r.score,
          passed: r.passed,
          completedAt: r.completed_at,
        }));

        recommendedLessons = data.recommended_lessons.map((l) => ({
          conceptId: l.concept_id,
          conceptTitle: l.concept_title,
          courseTitle: l.course_title,
          summary: l.summary,
          masteryScore: l.mastery_score,
        }));
      }
    } catch (err) {
      queryError =
        err instanceof Error ? err.message : "Failed to load dashboard data.";
    }
  }

  return (
    <div className="min-h-screen bg-background bg-radial-spotlight">
      <Navbar userEmail={userEmail} />
      <DashboardClient
        userEmail={userEmail || "Learner"}
        loadError={queryError}
        overallMastery={overallMastery}
        streakDays={streakDays}
        completedCount={completedCount}
        masteredConceptsCount={masteredConceptsCount}
        totalConceptsCount={totalConceptsCount}
        courses={courses}
        weeklyActivity={weeklyActivity}
        recentPerformance={recentPerformance}
        recommendedLessons={recommendedLessons}
      />
    </div>
  );
}
