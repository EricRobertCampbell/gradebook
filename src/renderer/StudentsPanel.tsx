import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { Student, StudentFields, StudentImportApplyResult } from "../shared/ipc";
import { personDisplayName, personDistinctFullName } from "../shared/person-name";
import "./components/common/ActionButton.css";
import { ErrorDisplay } from "./components/common/ErrorDisplay";
import { Modal } from "./components/common/Modal";
import "./components/common/RecordList.css";
import { emptyStudentFields, StudentDetailsFields } from "./components/StudentDetailsFields";
import { StudentImportModal } from "./components/StudentImportModal";
import { describeError, type DisplayError } from "./errors";
import { studentPath } from "./paths";
import { createStudent, listStudents } from "./students";
import "./StudentsPanel.css";

export function StudentsPanel() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Array<Student>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<DisplayError | null>(null);
  const [formError, setFormError] = useState<DisplayError | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importedIds, setImportedIds] = useState<Array<number> | null>(null);
  const [fields, setFields] = useState<StudentFields>(emptyStudentFields());

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setStudents(await listStudents());
    } catch (caught) {
      setError(describeError(caught, "The students could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  function openAddModal(): void {
    setFields(emptyStudentFields());
    setFormError(null);
    setFormOpen(true);
  }

  function closeFormModal(): void {
    if (saving) {
      return;
    }

    setFormOpen(false);
    setFormError(null);
    setFields(emptyStudentFields());
  }

  async function onSubmitStudent(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      await createStudent(fields);
      setFormOpen(false);
      setFormError(null);
      setFields(emptyStudentFields());
      await loadStudents();
    } catch (caught) {
      setFormError(describeError(caught, "The student could not be created."));
    } finally {
      setSaving(false);
    }
  }

  async function onImported(result: StudentImportApplyResult): Promise<void> {
    setImportedIds(result.studentIds.length > 0 ? result.studentIds : null);
    await loadStudents();
  }

  const visibleStudents =
    importedIds === null
      ? students
      : students.filter((student) => importedIds.includes(student.id));

  const busyMessage = saving ? "Adding student…" : loading ? "Loading students…" : null;

  return (
    <>
      <p className="lede">Choose a student to open their page, or add a new one.</p>

      {busyMessage ? (
        <p className="muted" aria-live="polite">
          {busyMessage}
        </p>
      ) : null}

      <ErrorDisplay error={error} />

      {importedIds !== null ? (
        <p className="students-import-filter" aria-live="polite">
          Showing {visibleStudents.length} student{visibleStudents.length === 1 ? "" : "s"} from the
          last import.{" "}
          <button type="button" className="text-button" onClick={() => setImportedIds(null)}>
            Show all students
          </button>
        </p>
      ) : null}

      {!loading && visibleStudents.length === 0 ? (
        <p className="muted">
          {importedIds !== null
            ? "No students from that import are in the list."
            : "No students yet."}
        </p>
      ) : null}

      {visibleStudents.length > 0 ? (
        <ul className="record-list">
          {visibleStudents.map((student) => (
            <li key={student.id} className="record-item">
              <button
                type="button"
                className="record-button"
                onClick={() => navigate(studentPath(student.id))}
              >
                {personDisplayName(student)}
                {personDistinctFullName(student) ? (
                  <span className="record-button-meta">{personDistinctFullName(student)}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="students-panel-actions">
        <button type="button" className="action-button record-add-button" onClick={openAddModal}>
          Add student
        </button>
        <button
          type="button"
          className="action-button action-button--secondary record-add-button"
          onClick={() => setImportOpen(true)}
        >
          Import students
        </button>
      </div>

      <Modal title="Add student" open={formOpen} onClose={closeFormModal}>
        <form className="student-form" onSubmit={(event) => void onSubmitStudent(event)}>
          <ErrorDisplay error={formError} />
          <StudentDetailsFields values={fields} onChange={setFields} disabled={saving} />
          <div className="modal-actions">
            <button
              type="button"
              className="action-button action-button--secondary"
              onClick={closeFormModal}
            >
              Cancel
            </button>
            <button type="submit" className="action-button" disabled={saving}>
              {saving ? "Adding…" : "Create student"}
            </button>
          </div>
        </form>
      </Modal>

      <StudentImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(result) => void onImported(result)}
      />
    </>
  );
}
