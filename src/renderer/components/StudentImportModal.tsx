import { useId, useRef, useState } from "react";
import type {
  ClassLookupInput,
  StudentImportApplyResult,
  StudentImportColumnMapping,
  StudentImportMatchAction,
  StudentImportMatchRule,
  StudentImportPreviewResult,
} from "../../shared/ipc";
import { describeError, type DisplayError } from "../errors";
import {
  applyStudentImport,
  fileToSpreadsheetContents,
  previewStudentImport,
} from "../student-import";
import "./common/ActionButton.css";
import { ErrorDisplay } from "./common/ErrorDisplay";
import { Modal } from "./common/Modal";
import "./StudentImportModal.css";

interface StudentImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (result: StudentImportApplyResult) => void;
  classEnrolment?: ClassLookupInput;
}

interface ImportColumn {
  index: number;
  label: string;
}

interface MappingSelectProps {
  label: string;
  required?: boolean;
  columns: Array<ImportColumn>;
  value: number;
  onChange: (value: number) => void;
}

interface OptionalMappingSelectProps {
  label: string;
  columns: Array<ImportColumn>;
  value: number | null;
  onChange: (value: number | null) => void;
}

type Step = "file" | "map" | "summary";

const emptyMapping: StudentImportColumnMapping = {
  firstName: 0,
  lastName: 0,
  preferredName: null,
  email: null,
  notes: null,
};

export function StudentImportModal({
  open,
  onClose,
  onImported,
  classEnrolment,
}: StudentImportModalProps) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("file");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DisplayError | null>(null);
  const [fileName, setFileName] = useState("");
  const [contents, setContents] = useState<Array<number> | null>(null);
  const [preview, setPreview] = useState<StudentImportPreviewResult | null>(null);
  const [firstRowIsHeader, setFirstRowIsHeader] = useState(true);
  const [mapping, setMapping] = useState<StudentImportColumnMapping>(emptyMapping);
  const [matchAction, setMatchAction] = useState<StudentImportMatchAction>("create");
  const [matchRule, setMatchRule] = useState<StudentImportMatchRule>("name");
  const [result, setResult] = useState<StudentImportApplyResult | null>(null);

  function resetState(): void {
    setStep("file");
    setBusy(false);
    setError(null);
    setFileName("");
    setContents(null);
    setPreview(null);
    setFirstRowIsHeader(true);
    setMapping(emptyMapping);
    setMatchAction("create");
    setMatchRule("name");
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleClose(): void {
    if (busy) {
      return;
    }

    resetState();
    onClose();
  }

  async function onFileChosen(file: File | undefined): Promise<void> {
    if (!file) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const bytes = await fileToSpreadsheetContents(file);
      const loaded = await previewStudentImport({ contents: bytes, fileName: file.name });
      setContents(bytes);
      setFileName(file.name);
      setPreview(loaded);
      setFirstRowIsHeader(loaded.headerDetected);
      setMapping(loaded.rememberedMapping ?? defaultMapping(loaded));
      setStep("map");
    } catch (caught) {
      setError(
        describeError(
          caught,
          "That spreadsheet could not be read. Check that it is a CSV or .xlsx file, then choose it again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function onConfirmImport(): Promise<void> {
    if (!contents || !preview) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const imported = await applyStudentImport({
        contents,
        fileName,
        columnMapping: mapping,
        firstRowIsHeader,
        matchAction,
        matchRule: matchAction === "create" ? undefined : matchRule,
        classEnrolment,
      });
      setResult(imported);
      setStep("summary");
      onImported(imported);
    } catch (caught) {
      setError(
        describeError(
          caught,
          "The students could not be imported. Check the details below, then try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  const columns = preview ? columnsFromPreview(preview, firstRowIsHeader) : [];
  const hasSingleColumn = columns.length < 2;
  const hasSameNameColumns = !hasSingleColumn && mapping.firstName === mapping.lastName;

  const title =
    step === "summary"
      ? "Import complete"
      : classEnrolment
        ? "Import students into this class"
        : "Import students";

  return (
    <Modal title={title} open={open} onClose={handleClose} className="student-import-modal">
      <ErrorDisplay error={error} />

      {step === "file" ? (
        <div className="student-import-step">
          <p className="modal-copy">
            Choose a CSV or Excel (.xlsx) file with up to 5,000 student rows. You will map columns
            to student fields before anything is saved.
          </p>
          <label className="student-import-file-label" htmlFor={fileInputId}>
            Spreadsheet file
          </label>
          <input
            id={fileInputId}
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={busy}
            onChange={(event) => void onFileChosen(event.target.files?.[0])}
          />
          <div className="modal-actions">
            <button
              type="button"
              className="action-button action-button--secondary"
              onClick={handleClose}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      {step === "map" && preview ? (
        <div className="student-import-step">
          <p className="modal-copy muted">File: {fileName}</p>

          <label className="student-import-checkbox">
            <input
              type="checkbox"
              checked={firstRowIsHeader}
              disabled={busy}
              onChange={(event) => setFirstRowIsHeader(event.target.checked)}
            />
            First row is a header
          </label>

          <fieldset className="student-import-fieldset" disabled={busy}>
            <legend>Column mapping</legend>
            <MappingSelect
              label="First name"
              required
              columns={columns}
              value={mapping.firstName}
              onChange={(value) => setMapping({ ...mapping, firstName: value })}
            />
            <MappingSelect
              label="Last name"
              required
              columns={columns}
              value={mapping.lastName}
              onChange={(value) => setMapping({ ...mapping, lastName: value })}
            />
            <OptionalMappingSelect
              label="Preferred name"
              columns={columns}
              value={mapping.preferredName}
              onChange={(value) => setMapping({ ...mapping, preferredName: value })}
            />
            <OptionalMappingSelect
              label="Email"
              columns={columns}
              value={mapping.email}
              onChange={(value) => setMapping({ ...mapping, email: value })}
            />
            <OptionalMappingSelect
              label="Notes"
              columns={columns}
              value={mapping.notes}
              onChange={(value) => setMapping({ ...mapping, notes: value })}
            />
          </fieldset>

          {hasSingleColumn ? (
            <p className="student-import-warning" role="alert">
              This spreadsheet has only one column, but first and last names need separate columns.
              Split the names into two columns in your spreadsheet, then choose the file again.
            </p>
          ) : null}

          {hasSameNameColumns ? (
            <p className="student-import-warning" role="alert">
              First name and last name must use different columns. Choose another column for one of
              them.
            </p>
          ) : null}

          <fieldset className="student-import-fieldset" disabled={busy}>
            <legend>When a row matches an existing student</legend>
            <label className="student-import-radio">
              <input
                type="radio"
                name="match-action"
                checked={matchAction === "create"}
                onChange={() => setMatchAction("create")}
              />
              Create another student
            </label>
            <label className="student-import-radio">
              <input
                type="radio"
                name="match-action"
                checked={matchAction === "skip"}
                onChange={() => setMatchAction("skip")}
              />
              Skip the row
            </label>
            <label className="student-import-radio">
              <input
                type="radio"
                name="match-action"
                checked={matchAction === "update"}
                onChange={() => setMatchAction("update")}
              />
              Update the existing student
            </label>
          </fieldset>

          {matchAction === "update" ? (
            <p className="modal-copy muted">
              An empty cell in a mapped column clears that field on the existing student.
            </p>
          ) : null}

          {matchAction !== "create" ? (
            <fieldset className="student-import-fieldset" disabled={busy}>
              <legend>Match by</legend>
              <label className="student-import-radio">
                <input
                  type="radio"
                  name="match-rule"
                  checked={matchRule === "name"}
                  onChange={() => setMatchRule("name")}
                />
                First and last name
              </label>
              <label className="student-import-radio">
                <input
                  type="radio"
                  name="match-rule"
                  checked={matchRule === "email"}
                  onChange={() => setMatchRule("email")}
                />
                Email address
              </label>
            </fieldset>
          ) : null}

          <h3 className="student-import-preview-heading">Preview</h3>
          <div className="student-import-preview-wrap">
            <table className="student-import-preview">
              <thead>
                <tr>
                  <th>First</th>
                  <th>Last</th>
                  <th>Preferred</th>
                  <th>Email</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {mappedPreviewRows(preview.previewRows, firstRowIsHeader).map((row, index) => (
                  <tr key={index}>
                    <td>{cellPreview(row, mapping.firstName)}</td>
                    <td>{cellPreview(row, mapping.lastName)}</td>
                    <td>{cellPreview(row, mapping.preferredName)}</td>
                    <td>{cellPreview(row, mapping.email)}</td>
                    <td>{cellPreview(row, mapping.notes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {mappedPreviewRows(preview.previewRows, firstRowIsHeader).length === 0 ? (
            <p className="muted">No data rows to preview.</p>
          ) : null}

          <div className="modal-actions">
            <button
              type="button"
              className="action-button action-button--secondary"
              onClick={handleClose}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="button"
              className="action-button"
              disabled={busy || hasSingleColumn || hasSameNameColumns}
              onClick={() => void onConfirmImport()}
            >
              {busy ? "Importing…" : "Import"}
            </button>
          </div>
        </div>
      ) : null}

      {step === "summary" && result ? (
        <div className="student-import-step">
          <ul className="student-import-summary">
            <li>Created: {result.created}</li>
            <li>Updated: {result.updated}</li>
            <li>Skipped: {result.skipped}</li>
            <li>Failed: {result.failed.length}</li>
          </ul>
          {result.failed.length > 0 ? (
            <ul className="student-import-failures">
              {result.failed.map((failure) => (
                <li key={`${failure.rowNumber}-${failure.message}`}>
                  Row {failure.rowNumber}: {failure.message}
                </li>
              ))}
            </ul>
          ) : null}
          {result.failed.length > 0 ? (
            <p className="modal-copy muted">
              Fix the failed rows in your spreadsheet and import the file again. Choose “Skip the
              row” for students who were already imported.
            </p>
          ) : null}
          <div className="modal-actions">
            <button type="button" className="action-button" onClick={handleClose}>
              Done
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function MappingSelect({ label, required, columns, value, onChange }: MappingSelectProps) {
  const selectId = useId();

  return (
    <div className="student-import-map-row">
      <label htmlFor={selectId}>
        {label}
        {required ? " *" : ""}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {columns.map((column) => (
          <option key={column.index} value={column.index}>
            {column.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function OptionalMappingSelect({ label, columns, value, onChange }: OptionalMappingSelectProps) {
  const selectId = useId();

  return (
    <div className="student-import-map-row">
      <label htmlFor={selectId}>{label}</label>
      <select
        id={selectId}
        value={value === null ? "" : String(value)}
        onChange={(event) => {
          const next = event.target.value;
          onChange(next === "" ? null : Number(next));
        }}
      >
        <option value="">Not mapped</option>
        {columns.map((column) => (
          <option key={column.index} value={column.index}>
            {column.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function columnsFromPreview(
  preview: StudentImportPreviewResult,
  firstRowIsHeader: boolean,
): Array<ImportColumn> {
  const header = firstRowIsHeader ? preview.previewRows[0] : undefined;

  return Array.from({ length: preview.columns.length }, (_, index) => {
    const label = header?.[index]?.trim();
    return { index, label: label && label.length > 0 ? label : `Column ${index + 1}` };
  });
}

function defaultMapping(preview: StudentImportPreviewResult): StudentImportColumnMapping {
  const last = Math.max(0, preview.columns.length - 1);
  return {
    firstName: 0,
    lastName: preview.columns.length > 1 ? 1 : last,
    preferredName: null,
    email: null,
    notes: null,
  };
}

function cellPreview(row: Array<string>, index: number | null): string {
  if (index === null) {
    return "";
  }

  return row[index] ?? "";
}

function mappedPreviewRows(
  previewRows: Array<Array<string>>,
  firstRowIsHeader: boolean,
): Array<Array<string>> {
  return firstRowIsHeader ? previewRows.slice(1) : previewRows;
}
