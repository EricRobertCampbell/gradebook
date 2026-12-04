import { Fragment, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  buildClassZScoreModel,
  formatZScore,
  type ClassZScoreModel,
  type ScopeToggleAvailability,
} from "../../shared/class-z-scores";
import {
  formatGradePercent,
  formatWeightPercent,
  gradeCellCommit,
  markEntryValue,
  markInputErrorMessage,
  markPresentation,
} from "../../shared/grades";
import {
  categoryChildToken,
  categoryChildTokens,
  parseCategoryChildToken,
  sortCategoryChildren,
} from "../../shared/grading-order";
import type {
  Adjustment,
  ClassGradebook,
  GradeCategory,
  GradeSubcategory,
  GradeWork,
  StudentGradeRow,
  StudentWorkGrade,
} from "../../shared/ipc";
import { personDisplayName } from "../../shared/person-name";
import { describeError, type DisplayError } from "../errors";
import { parseRequiredNumber } from "../form-numbers";
import { handleGradeMarkKeyDown } from "../grade-mark-navigation";
import {
  clearAssessmentMark,
  reorderCategories,
  reorderCategoryChildren,
  reorderSubcategoryWorks,
  setGoalMark,
  upsertAssessment,
} from "../grading";
import {
  classWorkDataPath,
  studentClassDataPath,
  studentClassReportPath,
  studentPath,
} from "../paths";
import { sortableListProps } from "../sortable";
import {
  readZScoreToggles,
  writeZScoreToggles,
  type ZScoreScope,
  type ZScoreToggleState,
} from "../z-score-toggles";
import "./ClassGradeTable.css";
import { ErrorDisplay } from "./common/ErrorDisplay";
import { ChevronIcon } from "./common/icons/ChevronIcon";
import { DocumentIcon } from "./common/icons/DocumentIcon";
import { ExcuseIcon } from "./common/icons/ExcuseIcon";
import { GraphIcon } from "./common/icons/GraphIcon";
import { PencilIcon } from "./common/icons/PencilIcon";
import { PlusIcon } from "./common/icons/PlusIcon";
import { CategoryExcuseModal } from "./CategoryExcuseModal";
import { GradeAssessmentModal, type AssessmentEditor } from "./GradeAssessmentModal";
import { GradeStructureEditor, type GradeStructureEditorTarget } from "./GradeStructureEditor";

type ClassGradeTableProps = {
  gradebook: ClassGradebook;
  classId: number;
  schoolYearName: string;
  classInternalName: string;
  onChanged: () => Promise<void>;
};

export function ClassGradeTable({
  gradebook,
  classId,
  schoolYearName,
  classInternalName,
  onChanged,
}: ClassGradeTableProps) {
  const [tableError, setTableError] = useState<DisplayError | null>(null);
  const [assessmentEditor, setAssessmentEditor] = useState<AssessmentEditor | null>(null);
  const [structureEditor, setStructureEditor] = useState<GradeStructureEditorTarget | null>(null);
  const [excuseEditor, setExcuseEditor] = useState<ExcuseEditor | null>(null);
  const [collapsedCategories, setCollapsedCategories] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const [collapsedSubcategories, setCollapsedSubcategories] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const [addedGoals, setAddedGoals] = useState<ReadonlySet<string>>(() => new Set());
  const [zScoreToggles, setZScoreToggles] = useState<ZScoreToggleState>(() =>
    readZScoreToggles(classId, localStorage),
  );
  const zScoreModel = buildClassZScoreModel(gradebook);

  useEffect(() => {
    setZScoreToggles(readZScoreToggles(classId, localStorage));
  }, [classId]);
  const visibleGoals = visibleGoalColumns(gradebook, addedGoals);
  const showSubcategoryRow = gradebook.categories.some(
    (category) => !categoryIsCollapsed(category, collapsedCategories),
  );
  const showWorkRow = gradebook.categories.some(
    (category) =>
      !categoryIsCollapsed(category, collapsedCategories) &&
      category.subcategories.some(
        (subcategory) => !subcategoryIsCollapsed(subcategory, collapsedSubcategories),
      ),
  );
  const headerRows = 1 + (showSubcategoryRow ? 1 : 0) + (showWorkRow ? 1 : 0);

  async function persistCategoryOrder(orderedIds: Array<number>): Promise<void> {
    setTableError(null);
    try {
      await reorderCategories({
        schoolYearName,
        internalName: classInternalName,
        orderedIds,
      });
      await onChanged();
    } catch (caught) {
      setTableError(describeError(caught, "Those categories could not be reordered."));
    }
  }

  async function persistCategoryChildren(categoryId: number, tokens: Array<string>): Promise<void> {
    setTableError(null);
    try {
      await reorderCategoryChildren({
        categoryId,
        items: tokens.map(parseCategoryChildToken),
      });
      await onChanged();
    } catch (caught) {
      setTableError(describeError(caught, "Those items could not be reordered."));
    }
  }

  async function persistSubcategoryWorks(
    subcategoryId: number,
    orderedIds: Array<number>,
  ): Promise<void> {
    setTableError(null);
    try {
      await reorderSubcategoryWorks({ subcategoryId, orderedIds });
      await onChanged();
    } catch (caught) {
      setTableError(describeError(caught, "Those pieces of work could not be reordered."));
    }
  }

  function revealGoal(key: string): void {
    setAddedGoals((current) => {
      if (current.has(key)) {
        return current;
      }

      const next = new Set(current);
      next.add(key);
      return next;
    });
  }

  function setZScoreToggle(scope: ZScoreScope, enabled: boolean): void {
    const next = { ...zScoreToggles, [scope]: enabled };
    setZScoreToggles(next);
    writeZScoreToggles(classId, next, localStorage);
  }

  const excuseTarget = excuseEditor ? findExcuseTarget(gradebook, excuseEditor) : null;
  const zScoreLegendId = useId();
  const activeZScoreScopes = activeZScoreLegendScopes(zScoreToggles, zScoreModel.availability);

  return (
    <div className="grade-table-wrap">
      <ErrorDisplay error={tableError} />
      <div className="grade-table-toolbar">
        <ZScoreToggleControls
          availability={zScoreModel.availability}
          toggles={zScoreToggles}
          legendId={activeZScoreScopes.length > 0 ? zScoreLegendId : undefined}
          onToggle={setZScoreToggle}
        />
        <button
          type="button"
          className="grade-table-add-button"
          onClick={() =>
            setStructureEditor({
              kind: "create-category",
              schoolYearName,
              internalName: classInternalName,
            })
          }
        >
          <PlusIcon />
          Add category
        </button>
      </div>
      {activeZScoreScopes.length > 0 ? (
        <p className="grade-table-z-legend" id={zScoreLegendId}>
          Z-scores are standard deviations from the class mean for that scope (
          {activeZScoreScopes.join(", ")}).
        </p>
      ) : null}
      {gradebook.categories.length === 0 ? (
        <p className="muted">No categories yet. Add a category to start recording marks.</p>
      ) : null}
      <div className="grade-table-scroll">
        <table className="grade-table">
          <thead>
            <tr>
              <th className="grade-table-student" rowSpan={headerRows}>
                Student
              </th>
              {gradebook.categories.map((category) => {
                const collapsed = categoryIsCollapsed(category, collapsedCategories);
                const canCollapse = canCollapseCategory(category);
                const showGoal = visibleGoals.categories.has(category.id);

                return (
                  <Fragment key={category.id}>
                    <th
                      className={collapsed ? "grade-table-header-bottom" : undefined}
                      colSpan={categoryHeaderSpan(
                        category,
                        visibleGoals,
                        collapsedCategories,
                        collapsedSubcategories,
                      )}
                      rowSpan={collapsed ? headerRows : undefined}
                      {...sortableListProps(
                        "categories",
                        String(category.id),
                        gradebook.categories.map((item) => String(item.id)),
                        (tokens) => void persistCategoryOrder(tokens.map((id) => Number(id))),
                      )}
                    >
                      <HeaderLabel
                        name={category.name}
                        description={category.notes}
                        weight={category.weight}
                        onEdit={() => setStructureEditor({ kind: "category", category })}
                        editLabel={`Edit ${category.name}`}
                        onAdd={() =>
                          setStructureEditor({
                            kind: "create-subcategory",
                            categoryId: category.id,
                          })
                        }
                        addLabel={`Add sub-category to ${category.name}`}
                        onAddWork={() =>
                          setStructureEditor({
                            kind: "create-work",
                            categoryId: category.id,
                          })
                        }
                        addWorkLabel={`Add work to ${category.name}`}
                        onExcuse={() =>
                          setExcuseEditor({ categoryId: category.id, subcategoryId: null })
                        }
                        excuseLabel={`Excuse students for ${category.name}`}
                        onAddGoal={
                          showGoal ? undefined : () => revealGoal(categoryGoalKey(category.id))
                        }
                        addGoalLabel={`Add a goal mark for ${category.name}`}
                        collapsed={collapsed}
                        onToggleCollapse={
                          canCollapse
                            ? () =>
                                setCollapsedCategories((current) =>
                                  toggleCollapsed(current, category.id),
                                )
                            : undefined
                        }
                        collapseLabel={
                          canCollapse
                            ? collapsed
                              ? `Expand ${category.name}`
                              : `Collapse ${category.name}`
                            : undefined
                        }
                      />
                    </th>
                    {showGoal ? <GoalHeader rowSpan={headerRows} /> : null}
                  </Fragment>
                );
              })}
              <th className="grade-table-total" rowSpan={headerRows}>
                <div className="grade-header">
                  <div className="grade-header-title">
                    <span>Course</span>
                    {visibleGoals.course ? null : (
                      <button
                        type="button"
                        className="grade-header-goal"
                        aria-label="Add a course goal mark"
                        onClick={() => revealGoal(courseGoalKey())}
                      >
                        Goal
                      </button>
                    )}
                  </div>
                </div>
              </th>
              {visibleGoals.course ? <GoalHeader rowSpan={headerRows} /> : null}
            </tr>
            {showSubcategoryRow ? (
              <tr>
                {gradebook.categories.map((category) =>
                  categoryIsCollapsed(category, collapsedCategories) ? null : (
                    <CategorySubheaders
                      key={category.id}
                      classId={classId}
                      category={category}
                      collapsedSubcategories={collapsedSubcategories}
                      visibleGoals={visibleGoals}
                      onRevealGoal={revealGoal}
                      subcategoryRowSpan={showWorkRow ? 2 : 1}
                      onToggleSubcategory={(subcategoryId) =>
                        setCollapsedSubcategories((current) =>
                          toggleCollapsed(current, subcategoryId),
                        )
                      }
                      onEditSubcategory={(subcategory) =>
                        setStructureEditor({ kind: "subcategory", subcategory })
                      }
                      onAddWork={(subcategory) =>
                        setStructureEditor({
                          kind: "create-work",
                          subcategoryId: subcategory.id,
                        })
                      }
                      onExcuseSubcategory={(subcategory) =>
                        setExcuseEditor({ categoryId: category.id, subcategoryId: subcategory.id })
                      }
                      onEditWork={(work) => setStructureEditor({ kind: "work", work })}
                      onReorderChildren={(tokens) =>
                        void persistCategoryChildren(category.id, tokens)
                      }
                    />
                  ),
                )}
              </tr>
            ) : null}
            {showWorkRow ? (
              <tr>
                {gradebook.categories.flatMap((category) => {
                  if (categoryIsCollapsed(category, collapsedCategories)) {
                    return [];
                  }

                  return sortCategoryChildren(category.subcategories, category.works).flatMap(
                    (child) => {
                      if (child.kind === "work") {
                        return [];
                      }

                      const subcategory = child.item;
                      if (subcategoryIsCollapsed(subcategory, collapsedSubcategories)) {
                        return [];
                      }

                      return [
                        ...subcategory.works.flatMap((work) => {
                          const showGoal = visibleGoals.works.has(work.id);

                          return [
                            <th
                              key={work.id}
                              className="grade-table-work"
                              colSpan={2}
                              {...sortableListProps(
                                `subcategory-works-${subcategory.id}`,
                                String(work.id),
                                subcategory.works.map((item) => String(item.id)),
                                (tokens) =>
                                  void persistSubcategoryWorks(
                                    subcategory.id,
                                    tokens.map((id) => Number(id)),
                                  ),
                              )}
                            >
                              <HeaderLabel
                                name={work.name}
                                description={work.notes}
                                detail={workHeaderDetail(work)}
                                weight={work.weight}
                                onEdit={() => setStructureEditor({ kind: "work", work })}
                                editLabel={`Edit ${work.name}`}
                                dataHref={classWorkDataPath(classId, work.id)}
                                dataLabel={`Data for ${work.name}`}
                                onAddGoal={
                                  showGoal ? undefined : () => revealGoal(workGoalKey(work.id))
                                }
                                addGoalLabel={`Add a goal mark for ${work.name}`}
                              />
                            </th>,
                            showGoal ? <GoalHeader key={`goal-${work.id}`} /> : null,
                          ];
                        }),
                        <th key={`sub-${subcategory.id}`} className="grade-table-summary">
                          %
                        </th>,
                      ];
                    },
                  );
                })}
              </tr>
            ) : null}
          </thead>
          <tbody>
            <AverageRow
              gradebook={gradebook}
              zScoreModel={zScoreModel}
              collapsedCategories={collapsedCategories}
              collapsedSubcategories={collapsedSubcategories}
              visibleGoals={visibleGoals}
            />
            {gradebook.students.map((row, studentIndex) => (
              <GradeRow
                key={row.student.id}
                gradebook={gradebook}
                classId={classId}
                row={row}
                studentIndex={studentIndex}
                zScoreModel={zScoreModel}
                zScoreToggles={zScoreToggles}
                collapsedCategories={collapsedCategories}
                collapsedSubcategories={collapsedSubcategories}
                visibleGoals={visibleGoals}
                onChanged={onChanged}
                onError={setTableError}
                onOpenAssessment={(work, workGrade) =>
                  setAssessmentEditor({
                    studentId: row.student.id,
                    studentName: personDisplayName(row.student),
                    work,
                    workGrade,
                  })
                }
              />
            ))}
          </tbody>
        </table>
      </div>
      {assessmentEditor ? (
        <GradeAssessmentModal
          editor={latestEditor(gradebook, assessmentEditor)}
          onClose={() => setAssessmentEditor(null)}
          onChanged={onChanged}
        />
      ) : null}
      {structureEditor ? (
        <GradeStructureEditor
          target={structureEditor}
          onClose={() => setStructureEditor(null)}
          onChanged={onChanged}
        />
      ) : null}
      {excuseTarget ? (
        <CategoryExcuseModal
          gradebook={gradebook}
          category={excuseTarget.category}
          subcategory={excuseTarget.subcategory}
          onClose={() => setExcuseEditor(null)}
          onChanged={onChanged}
          onError={setTableError}
        />
      ) : null}
    </div>
  );
}

function CategorySubheaders({
  classId,
  category,
  collapsedSubcategories,
  visibleGoals,
  onRevealGoal,
  subcategoryRowSpan,
  onToggleSubcategory,
  onEditSubcategory,
  onAddWork,
  onExcuseSubcategory,
  onEditWork,
  onReorderChildren,
}: {
  classId: number;
  category: GradeCategory;
  collapsedSubcategories: ReadonlySet<number>;
  visibleGoals: VisibleGoals;
  onRevealGoal: (key: string) => void;
  subcategoryRowSpan: number;
  onToggleSubcategory: (subcategoryId: number) => void;
  onEditSubcategory: (subcategory: GradeSubcategory) => void;
  onAddWork: (subcategory: GradeSubcategory) => void;
  onExcuseSubcategory: (subcategory: GradeSubcategory) => void;
  onEditWork: (work: GradeWork) => void;
  onReorderChildren: (tokens: Array<string>) => void;
}) {
  const childTokens = categoryChildTokens(category.subcategories, category.works);

  return (
    <>
      {sortCategoryChildren(category.subcategories, category.works).map((child) => {
        if (child.kind === "work") {
          const work = child.item;
          const showWorkGoal = visibleGoals.works.has(work.id);
          return (
            <Fragment key={`category-work-${work.id}`}>
              <th
                className="grade-table-work grade-table-header-bottom"
                colSpan={2}
                rowSpan={subcategoryRowSpan}
                {...sortableListProps(
                  `category-children-${category.id}`,
                  categoryChildToken("work", work.id),
                  childTokens,
                  onReorderChildren,
                )}
              >
                <HeaderLabel
                  name={work.name}
                  description={work.notes}
                  detail={workHeaderDetail(work)}
                  weight={work.weight}
                  onEdit={() => onEditWork(work)}
                  editLabel={`Edit ${work.name}`}
                  dataHref={classWorkDataPath(classId, work.id)}
                  dataLabel={`Data for ${work.name}`}
                  onAddGoal={showWorkGoal ? undefined : () => onRevealGoal(workGoalKey(work.id))}
                  addGoalLabel={`Add a goal mark for ${work.name}`}
                />
              </th>
              {showWorkGoal ? <GoalHeader rowSpan={subcategoryRowSpan} /> : null}
            </Fragment>
          );
        }

        const subcategory = child.item;
        const collapsed = subcategoryIsCollapsed(subcategory, collapsedSubcategories);
        const canCollapse = canCollapseSubcategory(subcategory);
        const showGoal = visibleGoals.subcategories.has(subcategory.id);

        return (
          <Fragment key={subcategory.id}>
            <th
              className={collapsed ? "grade-table-header-bottom" : undefined}
              colSpan={subcategoryHeaderSpan(subcategory, visibleGoals, collapsedSubcategories)}
              rowSpan={collapsed ? subcategoryRowSpan : undefined}
              {...sortableListProps(
                `category-children-${category.id}`,
                categoryChildToken("subcategory", subcategory.id),
                childTokens,
                onReorderChildren,
              )}
            >
              <HeaderLabel
                name={subcategory.name}
                weight={subcategory.weight}
                onEdit={() => onEditSubcategory(subcategory)}
                editLabel={`Edit ${subcategory.name}`}
                onAdd={() => onAddWork(subcategory)}
                addLabel={`Add work to ${subcategory.name}`}
                onExcuse={() => onExcuseSubcategory(subcategory)}
                excuseLabel={`Excuse students for ${subcategory.name}`}
                onAddGoal={
                  showGoal ? undefined : () => onRevealGoal(subcategoryGoalKey(subcategory.id))
                }
                addGoalLabel={`Add a goal mark for ${subcategory.name}`}
                collapsed={collapsed}
                onToggleCollapse={
                  canCollapse ? () => onToggleSubcategory(subcategory.id) : undefined
                }
                collapseLabel={
                  canCollapse
                    ? collapsed
                      ? `Expand ${subcategory.name}`
                      : `Collapse ${subcategory.name}`
                    : undefined
                }
              />
            </th>
            {showGoal ? <GoalHeader rowSpan={subcategoryRowSpan} /> : null}
          </Fragment>
        );
      })}
      <th className="grade-table-summary" rowSpan={subcategoryRowSpan}>
        Unit
      </th>
    </>
  );
}

function GoalHeader({ rowSpan }: { rowSpan?: number }) {
  return (
    <th className="grade-table-goal grade-table-header-bottom" rowSpan={rowSpan}>
      Goal
    </th>
  );
}

function HeaderLabel({
  name,
  description,
  detail,
  weight,
  onEdit,
  editLabel,
  dataHref,
  dataLabel,
  onAdd,
  addLabel,
  onAddWork,
  addWorkLabel,
  onExcuse,
  excuseLabel,
  onAddGoal,
  addGoalLabel,
  collapsed,
  onToggleCollapse,
  collapseLabel,
}: {
  name: string;
  description?: string;
  detail?: string;
  weight: number;
  onEdit: () => void;
  editLabel: string;
  dataHref?: string;
  dataLabel?: string;
  onAdd?: () => void;
  addLabel?: string;
  onAddWork?: () => void;
  addWorkLabel?: string;
  onExcuse?: () => void;
  excuseLabel?: string;
  onAddGoal?: () => void;
  addGoalLabel?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  collapseLabel?: string;
}) {
  return (
    <div className="grade-header">
      <div className="grade-header-title">
        {onToggleCollapse && collapseLabel ? (
          <button
            type="button"
            className="grade-header-edit"
            aria-label={collapseLabel}
            aria-expanded={!collapsed}
            onClick={onToggleCollapse}
          >
            <ChevronIcon direction={collapsed ? "right" : "left"} />
          </button>
        ) : null}
        <span>{name}</span>
        <button type="button" className="grade-header-edit" aria-label={editLabel} onClick={onEdit}>
          <PencilIcon />
        </button>
        {dataHref && dataLabel ? (
          <Link to={dataHref} className="grade-header-edit" aria-label={dataLabel}>
            <GraphIcon />
          </Link>
        ) : null}
        {onAdd && addLabel ? (
          <button type="button" className="grade-header-edit" aria-label={addLabel} onClick={onAdd}>
            <PlusIcon />
          </button>
        ) : null}
        {onAddWork && addWorkLabel ? (
          <button
            type="button"
            className="grade-header-edit"
            aria-label={addWorkLabel}
            onClick={onAddWork}
          >
            <PlusIcon />
          </button>
        ) : null}
        {onExcuse && excuseLabel ? (
          <button
            type="button"
            className="grade-header-edit"
            aria-label={excuseLabel}
            onClick={onExcuse}
          >
            <ExcuseIcon />
          </button>
        ) : null}
        {onAddGoal && addGoalLabel ? (
          <button
            type="button"
            className="grade-header-goal"
            aria-label={addGoalLabel}
            onClick={onAddGoal}
          >
            Goal
          </button>
        ) : null}
      </div>
      {description ? <span className="grade-header-detail">{description}</span> : null}
      {detail ? <span className="grade-header-detail">{detail}</span> : null}
      <span className="grade-header-weight">{formatWeightPercent(weight)}</span>
    </div>
  );
}

function AverageRow({
  gradebook,
  zScoreModel,
  collapsedCategories,
  collapsedSubcategories,
  visibleGoals,
}: {
  gradebook: ClassGradebook;
  zScoreModel: ClassZScoreModel;
  collapsedCategories: ReadonlySet<number>;
  collapsedSubcategories: ReadonlySet<number>;
  visibleGoals: VisibleGoals;
}) {
  return (
    <tr className="grade-table-average">
      <th className="grade-table-student" scope="row">
        Class average
      </th>
      {gradebook.categories.map((category, categoryIndex) => {
        const categoryAverage = zScoreModel.categories[categoryIndex];

        if (categoryIsCollapsed(category, collapsedCategories)) {
          return (
            <Fragment key={category.id}>
              <td className="grade-table-summary">
                {formatGradePercent(categoryAverage?.mean ?? null)}
              </td>
              {visibleGoals.categories.has(category.id) ? (
                <td className="grade-table-goal" />
              ) : null}
            </Fragment>
          );
        }

        return (
          <AverageCategoryCells
            key={category.id}
            category={category}
            categoryAverage={categoryAverage}
            collapsedSubcategories={collapsedSubcategories}
            visibleGoals={visibleGoals}
          />
        );
      })}
      <td className="grade-table-total">{formatGradePercent(zScoreModel.course.mean)}</td>
      {visibleGoals.course ? <td className="grade-table-goal" /> : null}
    </tr>
  );
}

function AverageCategoryCells({
  category,
  categoryAverage,
  collapsedSubcategories,
  visibleGoals,
}: {
  category: GradeCategory;
  categoryAverage: ClassZScoreModel["categories"][number] | undefined;
  collapsedSubcategories: ReadonlySet<number>;
  visibleGoals: VisibleGoals;
}) {
  return (
    <>
      {sortCategoryChildren(category.subcategories, category.works).map((child) => {
        if (child.kind === "work") {
          const workIndex = category.works.findIndex((work) => work.id === child.item.id);
          const workAverage = categoryAverage?.works[workIndex];
          return (
            <AverageWorkCells
              key={child.item.id}
              workName={child.item.name}
              percent={workAverage?.mean ?? null}
              showGoal={visibleGoals.works.has(child.item.id)}
            />
          );
        }

        const subcategory = child.item;
        const subcategoryIndex = category.subcategories.findIndex(
          (item) => item.id === subcategory.id,
        );
        const subcategoryAverage = categoryAverage?.subcategories[subcategoryIndex];

        if (subcategoryIsCollapsed(subcategory, collapsedSubcategories)) {
          return (
            <Fragment key={subcategory.id}>
              <td className="grade-table-summary">
                {formatGradePercent(subcategoryAverage?.mean ?? null)}
              </td>
              {visibleGoals.subcategories.has(subcategory.id) ? (
                <td className="grade-table-goal" />
              ) : null}
            </Fragment>
          );
        }

        return (
          <AverageSubcategoryCells
            key={subcategory.id}
            subcategory={subcategory}
            subcategoryAverage={subcategoryAverage}
            visibleGoals={visibleGoals}
          />
        );
      })}
      <td className="grade-table-summary">{formatGradePercent(categoryAverage?.mean ?? null)}</td>
      {visibleGoals.categories.has(category.id) ? <td className="grade-table-goal" /> : null}
    </>
  );
}

function AverageSubcategoryCells({
  subcategory,
  subcategoryAverage,
  visibleGoals,
}: {
  subcategory: GradeSubcategory;
  subcategoryAverage: ClassZScoreModel["categories"][number]["subcategories"][number] | undefined;
  visibleGoals: VisibleGoals;
}) {
  return (
    <>
      {subcategory.works.map((work, workIndex) => {
        const workAverage = subcategoryAverage?.works[workIndex];

        return (
          <AverageWorkCells
            key={work.id}
            workName={work.name}
            percent={workAverage?.mean ?? null}
            showGoal={visibleGoals.works.has(work.id)}
          />
        );
      })}
      <td className="grade-table-summary">
        {formatGradePercent(subcategoryAverage?.mean ?? null)}
      </td>
      {visibleGoals.subcategories.has(subcategory.id) ? <td className="grade-table-goal" /> : null}
    </>
  );
}

function AverageWorkCells({
  workName,
  percent,
  showGoal,
}: {
  workName: string;
  percent: number | null;
  showGoal: boolean;
}) {
  return (
    <>
      <td className="grade-cell" />
      <td className="grade-cell">
        <span className="grade-percent" aria-label={`${workName} class average percent`}>
          {formatGradePercent(percent)}
        </span>
      </td>
      {showGoal ? <td className="grade-table-goal" /> : null}
    </>
  );
}

function GradeRow({
  gradebook,
  classId,
  row,
  studentIndex,
  zScoreModel,
  zScoreToggles,
  collapsedCategories,
  collapsedSubcategories,
  visibleGoals,
  onChanged,
  onError,
  onOpenAssessment,
}: {
  gradebook: ClassGradebook;
  classId: number;
  row: StudentGradeRow;
  studentIndex: number;
  zScoreModel: ClassZScoreModel;
  zScoreToggles: ZScoreToggleState;
  collapsedCategories: ReadonlySet<number>;
  collapsedSubcategories: ReadonlySet<number>;
  visibleGoals: VisibleGoals;
  onChanged: () => Promise<void>;
  onError: (error: DisplayError | null) => void;
  onOpenAssessment: (work: GradeWork, workGrade: StudentWorkGrade) => void;
}) {
  const showCourseZ =
    zScoreToggles.course && zScoreModel.availability.course && zScoreModel.course.hasSampleStats;

  return (
    <tr>
      <th className="grade-table-student" scope="row">
        <span className="grade-table-student-name">
          <Link to={studentPath(row.student.id)}>{personDisplayName(row.student)}</Link>
          <Link
            to={studentClassDataPath(row.student.id, classId)}
            className="grade-table-report"
            aria-label={`Student data for ${personDisplayName(row.student)}`}
          >
            <GraphIcon />
          </Link>
          <Link
            to={studentClassReportPath(row.student.id, classId)}
            className="grade-table-report"
            aria-label={`Individual report for ${personDisplayName(row.student)}`}
          >
            <DocumentIcon />
          </Link>
        </span>
      </th>
      {gradebook.categories.map((category, categoryIndex) => {
        const categoryGrade = row.categories[categoryIndex];
        const categoryZ = zScoreModel.categories[categoryIndex];

        return (
          <CategoryCells
            key={category.id}
            category={category}
            categoryPercent={categoryGrade?.percent ?? null}
            categoryExcused={categoryGrade?.excused ?? false}
            categoryZScore={categoryZ?.zScores[studentIndex] ?? null}
            categoryHasSampleStats={categoryZ?.hasSampleStats ?? false}
            subcategoryGrades={categoryGrade?.subcategories ?? []}
            subcategoryZScores={categoryZ?.subcategories ?? []}
            workGrades={categoryGrade?.works ?? []}
            workZScores={categoryZ?.works ?? []}
            studentIndex={studentIndex}
            showAssessmentZScores={
              zScoreToggles.assessments && zScoreModel.availability.assessments
            }
            showCategoryZScores={zScoreToggles.categories && zScoreModel.availability.categories}
            showSubcategoryZScores={
              zScoreToggles.subcategories && zScoreModel.availability.subcategories
            }
            collapsed={categoryIsCollapsed(category, collapsedCategories)}
            collapsedSubcategories={collapsedSubcategories}
            visibleGoals={visibleGoals}
            studentId={row.student.id}
            categoryGoal={categoryGrade?.goalMark ?? null}
            onChanged={onChanged}
            onError={onError}
            onOpenAssessment={onOpenAssessment}
          />
        );
      })}
      <td className="grade-table-total">
        <PercentWithZScore
          percent={row.coursePercent}
          zScore={zScoreModel.course.zScores[studentIndex] ?? null}
          showZScore={showCourseZ}
          zScoreLabel="Course z-score"
        />
      </td>
      {visibleGoals.course ? (
        <GoalCell
          label="Course goal mark"
          goalMark={row.courseGoalMark}
          onSave={(goalMark) => setGoalMark({ studentId: row.student.id, classId, goalMark })}
          onChanged={onChanged}
          onError={onError}
        />
      ) : null}
    </tr>
  );
}

function CategoryCells({
  category,
  categoryPercent,
  categoryExcused,
  categoryZScore,
  categoryHasSampleStats,
  subcategoryGrades,
  subcategoryZScores,
  workGrades,
  workZScores,
  studentIndex,
  showAssessmentZScores,
  showCategoryZScores,
  showSubcategoryZScores,
  collapsed,
  collapsedSubcategories,
  visibleGoals,
  studentId,
  categoryGoal,
  onChanged,
  onError,
  onOpenAssessment,
}: {
  category: GradeCategory;
  categoryPercent: number | null;
  categoryExcused: boolean;
  categoryZScore: number | null;
  categoryHasSampleStats: boolean;
  subcategoryGrades: StudentGradeRow["categories"][number]["subcategories"];
  subcategoryZScores: ClassZScoreModel["categories"][number]["subcategories"];
  workGrades: Array<StudentWorkGrade>;
  workZScores: ClassZScoreModel["categories"][number]["works"];
  studentIndex: number;
  showAssessmentZScores: boolean;
  showCategoryZScores: boolean;
  showSubcategoryZScores: boolean;
  collapsed: boolean;
  collapsedSubcategories: ReadonlySet<number>;
  visibleGoals: VisibleGoals;
  studentId: number;
  categoryGoal: number | null;
  onChanged: () => Promise<void>;
  onError: (error: DisplayError | null) => void;
  onOpenAssessment: (work: GradeWork, workGrade: StudentWorkGrade) => void;
}) {
  const showCategoryZ = showCategoryZScores && categoryHasSampleStats;

  if (collapsed) {
    return (
      <>
        <SummaryCell
          excused={categoryExcused}
          percent={categoryPercent}
          zScore={categoryZScore}
          showZScore={showCategoryZ}
          zScoreLabel={`Z-score for ${category.name}`}
        />
        {visibleGoals.categories.has(category.id) ? (
          <GoalCell
            label={`Goal mark for ${category.name}`}
            goalMark={categoryGoal}
            onSave={(goalMark) => setGoalMark({ studentId, categoryId: category.id, goalMark })}
            onChanged={onChanged}
            onError={onError}
          />
        ) : null}
      </>
    );
  }

  return (
    <>
      {sortCategoryChildren(category.subcategories, category.works).map((child) => {
        if (child.kind === "work") {
          const workIndex = category.works.findIndex((work) => work.id === child.item.id);
          const work = child.item;
          const workGrade = workGrades[workIndex] ?? {
            workId: work.id,
            assessment: null,
            adjustments: [],
            percent: null,
            goalMark: null,
            excused: false,
          };
          const workZ = workZScores[workIndex];

          return (
            <MarkCells
              key={work.id}
              work={work}
              workGrade={workGrade}
              studentId={studentId}
              showGoal={visibleGoals.works.has(work.id)}
              zScore={workZ?.zScores[studentIndex] ?? null}
              showZScore={showAssessmentZScores && (workZ?.hasSampleStats ?? false)}
              onChanged={onChanged}
              onError={onError}
              onOpenAssessment={() => onOpenAssessment(work, workGrade)}
            />
          );
        }

        const subcategory = child.item;
        const subcategoryIndex = category.subcategories.findIndex(
          (item) => item.id === subcategory.id,
        );
        const subcategoryGrade = subcategoryGrades[subcategoryIndex];
        const subcategoryZ = subcategoryZScores[subcategoryIndex];

        return (
          <SubcategoryCells
            key={subcategory.id}
            subcategory={subcategory}
            subcategoryPercent={subcategoryGrade?.percent ?? null}
            subcategoryExcused={subcategoryGrade?.excused ?? false}
            subcategoryZScore={subcategoryZ?.zScores[studentIndex] ?? null}
            subcategoryHasSampleStats={subcategoryZ?.hasSampleStats ?? false}
            categoryExcused={categoryExcused}
            workGrades={subcategoryGrade?.works ?? []}
            workZScores={subcategoryZ?.works ?? []}
            studentIndex={studentIndex}
            showAssessmentZScores={showAssessmentZScores}
            showSubcategoryZScores={showSubcategoryZScores}
            collapsed={subcategoryIsCollapsed(subcategory, collapsedSubcategories)}
            visibleGoals={visibleGoals}
            studentId={studentId}
            subcategoryGoal={subcategoryGrade?.goalMark ?? null}
            onChanged={onChanged}
            onError={onError}
            onOpenAssessment={onOpenAssessment}
          />
        );
      })}
      <SummaryCell
        excused={categoryExcused}
        percent={categoryPercent}
        zScore={categoryZScore}
        showZScore={showCategoryZ}
        zScoreLabel={`Z-score for ${category.name}`}
      />
      {visibleGoals.categories.has(category.id) ? (
        <GoalCell
          label={`Goal mark for ${category.name}`}
          goalMark={categoryGoal}
          onSave={(goalMark) => setGoalMark({ studentId, categoryId: category.id, goalMark })}
          onChanged={onChanged}
          onError={onError}
        />
      ) : null}
    </>
  );
}

function SubcategoryCells({
  subcategory,
  subcategoryPercent,
  subcategoryExcused,
  subcategoryZScore,
  subcategoryHasSampleStats,
  categoryExcused,
  workGrades,
  workZScores,
  studentIndex,
  showAssessmentZScores,
  showSubcategoryZScores,
  collapsed,
  visibleGoals,
  studentId,
  subcategoryGoal,
  onChanged,
  onError,
  onOpenAssessment,
}: {
  subcategory: GradeSubcategory;
  subcategoryPercent: number | null;
  subcategoryExcused: boolean;
  subcategoryZScore: number | null;
  subcategoryHasSampleStats: boolean;
  categoryExcused: boolean;
  workGrades: Array<StudentWorkGrade>;
  workZScores: ClassZScoreModel["categories"][number]["subcategories"][number]["works"];
  studentIndex: number;
  showAssessmentZScores: boolean;
  showSubcategoryZScores: boolean;
  collapsed: boolean;
  visibleGoals: VisibleGoals;
  studentId: number;
  subcategoryGoal: number | null;
  onChanged: () => Promise<void>;
  onError: (error: DisplayError | null) => void;
  onOpenAssessment: (work: GradeWork, workGrade: StudentWorkGrade) => void;
}) {
  const excused = subcategoryExcused || categoryExcused;
  const showSubcategoryZ = showSubcategoryZScores && subcategoryHasSampleStats;

  if (collapsed) {
    return (
      <>
        <SummaryCell
          excused={excused}
          percent={subcategoryPercent}
          zScore={subcategoryZScore}
          showZScore={showSubcategoryZ}
          zScoreLabel={`Z-score for ${subcategory.name}`}
        />
        {visibleGoals.subcategories.has(subcategory.id) ? (
          <GoalCell
            label={`Goal mark for ${subcategory.name}`}
            goalMark={subcategoryGoal}
            onSave={(goalMark) =>
              setGoalMark({ studentId, subcategoryId: subcategory.id, goalMark })
            }
            onChanged={onChanged}
            onError={onError}
          />
        ) : null}
      </>
    );
  }

  return (
    <>
      {subcategory.works.map((work, workIndex) => {
        const workGrade = workGrades[workIndex] ?? {
          workId: work.id,
          assessment: null,
          adjustments: [],
          percent: null,
          goalMark: null,
          excused: false,
        };
        const workZ = workZScores[workIndex];

        return (
          <MarkCells
            key={work.id}
            work={work}
            workGrade={workGrade}
            studentId={studentId}
            showGoal={visibleGoals.works.has(work.id)}
            zScore={workZ?.zScores[studentIndex] ?? null}
            showZScore={showAssessmentZScores && (workZ?.hasSampleStats ?? false)}
            onChanged={onChanged}
            onError={onError}
            onOpenAssessment={() => onOpenAssessment(work, workGrade)}
          />
        );
      })}
      <SummaryCell
        excused={excused}
        percent={subcategoryPercent}
        zScore={subcategoryZScore}
        showZScore={showSubcategoryZ}
        zScoreLabel={`Z-score for ${subcategory.name}`}
      />
      {visibleGoals.subcategories.has(subcategory.id) ? (
        <GoalCell
          label={`Goal mark for ${subcategory.name}`}
          goalMark={subcategoryGoal}
          onSave={(goalMark) => setGoalMark({ studentId, subcategoryId: subcategory.id, goalMark })}
          onChanged={onChanged}
          onError={onError}
        />
      ) : null}
    </>
  );
}

function MarkCells({
  work,
  workGrade,
  studentId,
  showGoal,
  zScore,
  showZScore,
  onChanged,
  onError,
  onOpenAssessment,
}: {
  work: GradeWork;
  workGrade: StudentWorkGrade;
  studentId: number;
  showGoal: boolean;
  zScore: number | null;
  showZScore: boolean;
  onChanged: () => Promise<void>;
  onError: (error: DisplayError | null) => void;
  onOpenAssessment: () => void;
}) {
  const savedMark = workGrade.assessment
    ? markEntryValue(workGrade.assessment.status, workGrade.assessment.score)
    : "";
  const hasNote = assessmentHasNote(workGrade.assessment?.notes);
  const noteDescriptionId = `grade-note-${studentId}-${work.id}`;
  const [draft, setDraft] = useState(savedMark);
  const [saving, setSaving] = useState(false);
  const presentation = workGrade.assessment
    ? markPresentation(workGrade.assessment.status, workGrade.assessment.score)
    : null;
  const cellClassName = [
    "grade-cell",
    presentation && presentation.tone !== "counted" ? `grade-cell--${presentation.tone}` : "",
    presentation?.greyScore ? "grade-cell--exempt-score" : "",
  ]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    setDraft(savedMark);
  }, [savedMark]);

  async function saveScore(): Promise<void> {
    const trimmed = draft.trim();
    const commit = gradeCellCommit(workGrade.assessment, trimmed);

    if (commit.kind === "ignore") {
      return;
    }

    if (commit.kind === "invalid") {
      onError(markInputErrorMessage());
      return;
    }

    if (commit.kind === "delete") {
      setSaving(true);
      onError(null);
      try {
        await clearAssessmentMark({ workId: work.id, studentId });
        await onChanged();
      } catch (caught) {
        onError(
          describeError(
            caught,
            "The mark could not be cleared. Refresh the gradebook and try again.",
          ),
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    setSaving(true);
    onError(null);

    try {
      await upsertAssessment({
        workId: work.id,
        studentId,
        score: commit.score,
        status: commit.status,
      });
      await onChanged();
    } catch (caught) {
      onError(describeError(caught, "The mark could not be saved."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <td className={cellClassName}>
        <div className="grade-score">
          <input
            className="grade-score-input"
            type="text"
            inputMode="decimal"
            value={draft}
            aria-label={`${work.name} mark`}
            aria-describedby={hasNote ? noteDescriptionId : undefined}
            data-student-id={studentId}
            data-work-id={work.id}
            disabled={saving}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => void saveScore()}
            onKeyDown={handleGradeMarkKeyDown}
          />
          <button
            type="button"
            className="grade-score-edit"
            aria-label={`Edit ${work.name} assessment`}
            disabled={saving}
            onClick={onOpenAssessment}
          >
            <PencilIcon />
          </button>
          {hasNote ? (
            <span className="grade-note-mark" id={noteDescriptionId}>
              <span className="visually-hidden">Note for {work.name}</span>
              <span aria-hidden="true">note</span>
            </span>
          ) : null}
        </div>
      </td>
      <td className={cellClassName}>
        <span className="grade-percent">
          <PercentWithZScore
            percent={workGrade.percent}
            markText={presentation?.code ?? undefined}
            zScore={zScore}
            showZScore={showZScore}
            zScoreLabel={`Z-score for ${work.name}`}
          />
          {workGrade.adjustments.length > 0 ? (
            <AdjustmentMarker workName={work.name} adjustments={workGrade.adjustments} />
          ) : null}
        </span>
      </td>
      {showGoal ? (
        <GoalCell
          label={`Goal mark for ${work.name}`}
          goalMark={workGrade.goalMark}
          onSave={(goalMark) => setGoalMark({ studentId, workId: work.id, goalMark })}
          onChanged={onChanged}
          onError={onError}
        />
      ) : null}
    </>
  );
}

function GoalCell({
  label,
  goalMark,
  onSave,
  onChanged,
  onError,
}: {
  label: string;
  goalMark: number | null;
  onSave: (goalMark: number | null) => Promise<unknown>;
  onChanged: () => Promise<void>;
  onError: (error: DisplayError | null) => void;
}) {
  const saved = goalInputValue(goalMark);
  const [draft, setDraft] = useState(saved);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(saved);
  }, [saved]);

  async function save(): Promise<void> {
    const trimmed = draft.trim();

    if (trimmed === "") {
      if (goalMark === null) {
        return;
      }

      await persist(null);
      return;
    }

    let next: number;

    try {
      next = goalFraction(trimmed);
    } catch (caught) {
      onError(describeError(caught, "Enter a goal percent."));
      return;
    }

    if (goalInputValue(next) === saved) {
      setDraft(saved);
      return;
    }

    await persist(next);
  }

  async function persist(next: number | null): Promise<void> {
    setSaving(true);
    onError(null);

    try {
      await onSave(next);
      await onChanged();
    } catch (caught) {
      onError(describeError(caught, "The goal mark could not be saved."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <td className="grade-table-goal">
      <div className="grade-score">
        <input
          className="grade-score-input"
          type="text"
          inputMode="decimal"
          value={draft}
          aria-label={label}
          disabled={saving}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => void save()}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
        />
        <span className="grade-goal-suffix">%</span>
      </div>
    </td>
  );
}

function AdjustmentMarker({
  workName,
  adjustments,
}: {
  workName: string;
  adjustments: Array<Adjustment>;
}) {
  const tooltipId = useId();
  const markRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  function show(): void {
    const rect = markRef.current?.getBoundingClientRect();

    if (rect) {
      setCoords({ top: rect.bottom + 6, left: Math.max(8, rect.left - 8) });
    }

    setOpen(true);
  }

  return (
    <>
      <button
        ref={markRef}
        type="button"
        className="grade-adjusted-mark"
        aria-label={`Adjustments for ${workName}`}
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={show}
        onMouseLeave={() => setOpen(false)}
        onFocus={show}
        onBlur={() => setOpen(false)}
      >
        *
      </button>
      {open
        ? createPortal(
            <div
              id={tooltipId}
              role="tooltip"
              className="grade-adjusted-tooltip"
              style={{ top: coords.top, left: coords.left }}
            >
              <ul>
                {adjustments.map((adjustment) => (
                  <li key={adjustment.id}>
                    <strong>{adjustment.description}</strong>
                    <span>{adjustmentTooltipDetail(adjustment)}</span>
                  </li>
                ))}
              </ul>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function assessmentHasNote(notes: string | undefined): boolean {
  return (notes ?? "").trim() !== "";
}

function latestEditor(gradebook: ClassGradebook, editor: AssessmentEditor): AssessmentEditor {
  const row = gradebook.students.find((item) => item.student.id === editor.studentId);

  if (!row) {
    return editor;
  }

  for (const category of row.categories) {
    const categoryWork = category.works.find((item) => item.workId === editor.work.id);

    if (categoryWork) {
      return { ...editor, workGrade: categoryWork };
    }

    for (const subcategory of category.subcategories) {
      const workGrade = subcategory.works.find((item) => item.workId === editor.work.id);

      if (workGrade) {
        return { ...editor, workGrade };
      }
    }
  }

  return editor;
}

interface ExcuseEditor {
  categoryId: number;
  subcategoryId: number | null;
}

function findExcuseTarget(
  gradebook: ClassGradebook,
  editor: ExcuseEditor,
): { category: GradeCategory; subcategory: GradeSubcategory | null } | null {
  const category = gradebook.categories.find((item) => item.id === editor.categoryId);

  if (!category) {
    return null;
  }

  if (editor.subcategoryId === null) {
    return { category, subcategory: null };
  }

  const subcategory = category.subcategories.find((item) => item.id === editor.subcategoryId);

  if (!subcategory) {
    return null;
  }

  return { category, subcategory };
}

function SummaryCell({
  excused,
  percent,
  zScore,
  showZScore,
  zScoreLabel,
}: {
  excused: boolean;
  percent: number | null;
  zScore: number | null;
  showZScore: boolean;
  zScoreLabel: string;
}) {
  if (excused) {
    return <td className="grade-table-summary grade-table-summary--excused">Excused</td>;
  }

  return (
    <td className="grade-table-summary">
      <PercentWithZScore
        percent={percent}
        zScore={zScore}
        showZScore={showZScore}
        zScoreLabel={zScoreLabel}
      />
    </td>
  );
}

function PercentWithZScore({
  percent,
  markText,
  zScore,
  showZScore,
  zScoreLabel,
}: {
  percent: number | null;
  markText?: string;
  zScore: number | null;
  showZScore: boolean;
  zScoreLabel: string;
}) {
  const formattedZScore = formatZScore(zScore);

  return (
    <span className="grade-percent-with-z">
      <span>{markText ?? formatGradePercent(percent)}</span>
      {showZScore ? (
        <span className="grade-z-score">
          <span className="visually-hidden">{`${zScoreLabel}: `}</span>
          {formattedZScore}
        </span>
      ) : null}
    </span>
  );
}

function ZScoreToggleControls({
  availability,
  toggles,
  legendId,
  onToggle,
}: {
  availability: ScopeToggleAvailability;
  toggles: ZScoreToggleState;
  legendId?: string;
  onToggle: (scope: ZScoreScope, enabled: boolean) => void;
}) {
  const options: Array<{ scope: ZScoreScope; label: string; available: boolean }> = [
    { scope: "assessments", label: "Assessment z-scores", available: availability.assessments },
    { scope: "categories", label: "Category z-scores", available: availability.categories },
    {
      scope: "subcategories",
      label: "Sub-category z-scores",
      available: availability.subcategories,
    },
    { scope: "course", label: "Course z-score", available: availability.course },
  ];
  const visible = options.filter((option) => option.available);

  if (visible.length === 0) {
    return null;
  }

  return (
    <div
      className="grade-table-z-toggles"
      role="group"
      aria-label="Z-score display"
      aria-describedby={legendId}
    >
      {visible.map((option) => (
        <label key={option.scope} className="grade-table-z-toggle">
          <input
            type="checkbox"
            checked={toggles[option.scope]}
            onChange={(event) => onToggle(option.scope, event.target.checked)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function activeZScoreLegendScopes(
  toggles: ZScoreToggleState,
  availability: ScopeToggleAvailability,
): Array<string> {
  const labels: Array<string> = [];

  if (toggles.assessments && availability.assessments) {
    labels.push("assessments");
  }

  if (toggles.categories && availability.categories) {
    labels.push("categories");
  }

  if (toggles.subcategories && availability.subcategories) {
    labels.push("sub-categories");
  }

  if (toggles.course && availability.course) {
    labels.push("course");
  }

  return labels;
}

function workHeaderDetail(work: GradeWork): string {
  if (work.date) {
    return `${work.date} · /${work.maximumScore}`;
  }

  return `/${work.maximumScore}`;
}

function canCollapseCategory(category: GradeCategory): boolean {
  return category.subcategories.length + category.works.length > 1;
}

function canCollapseSubcategory(subcategory: GradeSubcategory): boolean {
  return subcategory.works.length > 1;
}

function categoryIsCollapsed(
  category: GradeCategory,
  collapsedCategories: ReadonlySet<number>,
): boolean {
  return canCollapseCategory(category) && collapsedCategories.has(category.id);
}

function subcategoryIsCollapsed(
  subcategory: GradeSubcategory,
  collapsedSubcategories: ReadonlySet<number>,
): boolean {
  return canCollapseSubcategory(subcategory) && collapsedSubcategories.has(subcategory.id);
}

type VisibleGoals = {
  course: boolean;
  categories: ReadonlySet<number>;
  subcategories: ReadonlySet<number>;
  works: ReadonlySet<number>;
};

function categoryHeaderSpan(
  category: GradeCategory,
  goals: VisibleGoals,
  collapsedCategories: ReadonlySet<number>,
  collapsedSubcategories: ReadonlySet<number>,
): number {
  if (categoryIsCollapsed(category, collapsedCategories)) {
    return 1;
  }

  return (
    category.subcategories.reduce(
      (sum, subcategory) => sum + subcategoryCellCount(subcategory, goals, collapsedSubcategories),
      0,
    ) +
    category.works.reduce((sum, work) => sum + workCellCount(work.id, goals), 0) +
    1
  );
}

function subcategoryHeaderSpan(
  subcategory: GradeSubcategory,
  goals: VisibleGoals,
  collapsedSubcategories: ReadonlySet<number>,
): number {
  if (subcategoryIsCollapsed(subcategory, collapsedSubcategories)) {
    return 1;
  }

  return subcategory.works.reduce((sum, work) => sum + workCellCount(work.id, goals), 0) + 1;
}

function subcategoryCellCount(
  subcategory: GradeSubcategory,
  goals: VisibleGoals,
  collapsedSubcategories: ReadonlySet<number>,
): number {
  const goal = goals.subcategories.has(subcategory.id) ? 1 : 0;

  if (subcategoryIsCollapsed(subcategory, collapsedSubcategories)) {
    return 1 + goal;
  }

  return subcategory.works.reduce((sum, work) => sum + workCellCount(work.id, goals), 0) + 1 + goal;
}

function workCellCount(workId: number, goals: VisibleGoals): number {
  return goals.works.has(workId) ? 3 : 2;
}

function visibleGoalColumns(gradebook: ClassGradebook, added: ReadonlySet<string>): VisibleGoals {
  const categories = new Set<number>();
  const subcategories = new Set<number>();
  const works = new Set<number>();
  let course = added.has(courseGoalKey());

  for (const row of gradebook.students) {
    if (row.courseGoalMark !== null) {
      course = true;
    }

    for (const category of row.categories) {
      if (category.goalMark !== null) {
        categories.add(category.categoryId);
      }

      for (const subcategory of category.subcategories) {
        if (subcategory.goalMark !== null) {
          subcategories.add(subcategory.subcategoryId);
        }

        for (const work of subcategory.works) {
          if (work.goalMark !== null) {
            works.add(work.workId);
          }
        }
      }

      for (const work of category.works) {
        if (work.goalMark !== null) {
          works.add(work.workId);
        }
      }
    }
  }

  for (const key of added) {
    const categoryId = goalKeyId(key, "category");
    const subcategoryId = goalKeyId(key, "subcategory");
    const workId = goalKeyId(key, "work");

    if (categoryId !== null) {
      categories.add(categoryId);
    }

    if (subcategoryId !== null) {
      subcategories.add(subcategoryId);
    }

    if (workId !== null) {
      works.add(workId);
    }
  }

  return { course, categories, subcategories, works };
}

function courseGoalKey(): string {
  return "course";
}

function categoryGoalKey(id: number): string {
  return `category:${id}`;
}

function subcategoryGoalKey(id: number): string {
  return `subcategory:${id}`;
}

function workGoalKey(id: number): string {
  return `work:${id}`;
}

function goalKeyId(key: string, prefix: string): number | null {
  const marker = `${prefix}:`;

  if (!key.startsWith(marker)) {
    return null;
  }

  const id = Number(key.slice(marker.length));

  if (!Number.isInteger(id)) {
    return null;
  }

  return id;
}

function goalInputValue(goalMark: number | null): string {
  if (goalMark === null || !Number.isFinite(goalMark)) {
    return "";
  }

  return String(Math.round(goalMark * 1000) / 10);
}

function goalFraction(value: string): number {
  const percent = parseRequiredNumber(value, "Enter a goal percent.");

  if (percent < 0) {
    throw new Error("Enter a goal percent.");
  }

  return Math.round(percent * 10) / 1000;
}

function toggleCollapsed(current: ReadonlySet<number>, id: number): ReadonlySet<number> {
  const next = new Set(current);

  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }

  return next;
}

function adjustmentTooltipDetail(adjustment: Adjustment): string {
  const parts: Array<string> = [];

  if (adjustment.rawChange !== null) {
    parts.push(`Raw ${formatSigned(adjustment.rawChange)}`);
  }

  if (adjustment.percentChange !== null) {
    parts.push(`Percent ${formatSigned(adjustment.percentChange)}`);
  }

  if (adjustment.notes) {
    parts.push(adjustment.notes);
  }

  return parts.join(" · ");
}

function formatSigned(value: number): string {
  if (value > 0) {
    return `+${value}`;
  }

  return String(value);
}
