interface IndividualReportDocumentTitleInput {
  studentDisplayName?: string | null;
  classDisplayName?: string | null;
  schoolYearName?: string | null;
}

export function individualReportDocumentTitle({
  studentDisplayName,
  classDisplayName,
  schoolYearName,
}: IndividualReportDocumentTitleInput): string {
  return [studentDisplayName, classDisplayName, schoolYearName]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(" · ");
}
