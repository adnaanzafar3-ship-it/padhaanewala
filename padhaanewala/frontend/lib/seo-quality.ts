/**
 * Data-quality gate for indexable catalogue pages (G7).
 *
 * `notFound()` already handles unknown slugs. This module handles the quieter
 * defect: a record that exists in the database with a real slug, returns HTTP
 * 200, and carries no substantive content (for example, a 0-question mock test
 * or an empty blog stub).
 *
 * Detail routes pass `!isSubstantive*(record)` to `pageMetadata({ noindex })`,
 * and `resolveSitemapEntries()` filters empty API rows out of `/sitemap.xml`
 * so the sitemap never advertises thin pages.
 */

import type { BlogPost, College, Exam, MockTest, Scholarship } from "./types";
import type { CourseMeta } from "./data/courses";

/** True when a string carries real copy rather than blank space or `"—"`. */
export function hasSubstantiveText(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed !== "—" && trimmed !== "-";
}

export function isSubstantiveCollege(college: College): boolean {
  return (
    hasSubstantiveText(college.overview) ||
    hasSubstantiveText(college.tagline) ||
    college.courses.length > 0 ||
    college.reviewCount > 0
  );
}

export function isSubstantiveCourse(course: CourseMeta): boolean {
  return (
    hasSubstantiveText(course.overview) ||
    hasSubstantiveText(course.description) ||
    hasSubstantiveText(course.eligibility) ||
    hasSubstantiveText(course.careerInformation)
  );
}

export function isSubstantiveExam(exam: Exam): boolean {
  return (
    hasSubstantiveText(exam.overview) ||
    hasSubstantiveText(exam.eligibility) ||
    exam.pattern.length > 0 ||
    exam.dates.length > 0
  );
}

export function isSubstantiveScholarship(scholarship: Scholarship): boolean {
  return (
    hasSubstantiveText(scholarship.eligibility) ||
    hasSubstantiveText(scholarship.amount) ||
    scholarship.applicationProcess.length > 0 ||
    scholarship.documents.length > 0
  );
}

export function isSubstantiveBlogPost(post: BlogPost): boolean {
  return post.content.some(hasSubstantiveText) || hasSubstantiveText(post.excerpt);
}

export function isSubstantiveMockTest(test: MockTest): boolean {
  return test.questionCount > 0;
}
