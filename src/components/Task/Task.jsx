/* eslint-disable react/prop-types */
import React from "react";
import "./Task.css";
import { BsCircle } from "react-icons/bs";
import { MdCheckCircle, MdDelete, MdDragIndicator, MdEvent, MdStar, MdStarBorder, MdChecklist } from "react-icons/md";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { describeDue } from "../../utils/dueDate";
import { deleteTask, subtaskProgress, toggleDone, toggleStar } from "../../utils/tasks";

export const DueChip = ({ due, done }) => {
  const info = describeDue(due);
  if (!info) return null;
  return <span className={`task__due task__due--${done ? "done" : info.tone}`}><MdEvent />{info.label}</span>;
};

/** One task row. Click it to open the details panel; drag the handle to reorder or move it. */
const Task = ({ task, onOpen, where }) => {
  const done = !!task.isCompleted;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: "task", task },
    disabled: done,
  });
  const progress = subtaskProgress(task);
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };

  return (
    <div
      ref={setNodeRef}
      id={`task-${task.id}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`task__container${isDragging ? " is-dragging" : ""}${done ? " is-done" : ""}`}
      role="button"
      tabIndex={0}
      aria-label={`Open "${task.task_name}"`}
      onClick={() => onOpen?.(task)}
      onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) onOpen?.(task); }}
    >
      {!done && (
        <span
          className="task__handle"
          {...listeners}
          {...attributes}
          role="button"
          tabIndex={0}
          aria-label={`Drag "${task.task_name}" to reorder or move it`}
          onClick={(e) => e.stopPropagation()}
        >
          <MdDragIndicator />
        </span>
      )}
      <button
        type="button"
        className="task__check"
        aria-label={done ? `Mark "${task.task_name}" as not done` : `Mark "${task.task_name}" as done`}
        onClick={stop(() => toggleDone(task))}
      >
        {done ? <MdCheckCircle className="task__icon__done" /> : <BsCircle className="task__icon__circle" />}
      </button>
      <div className="task__text">
        <div className={done ? "task__name__completed" : "task__name"}>{task.task_name}</div>
        {task.notes && !done && <div className="task__notes">{task.notes}</div>}
        {(task.due_date || progress || where) && (
          <div className="task__meta">
            <DueChip due={task.due_date} done={done} />
            {progress && (
              <span className={`task__sub${progress.done === progress.total ? " is-complete" : ""}`}>
                <MdChecklist />{progress.done}/{progress.total}
              </span>
            )}
            {where && <span className="task__where">{where}</span>}
          </div>
        )}
      </div>
      {done ? (
        <button type="button" className="task__iconbtn task__delete" aria-label={`Delete "${task.task_name}"`} onClick={stop(() => deleteTask(task.id))}>
          <MdDelete />
        </button>
      ) : (
        <>
          <button
            type="button"
            className={`task__iconbtn task__star${task.starred ? " is-on" : ""}`}
            aria-pressed={!!task.starred}
            aria-label={task.starred ? `Unstar "${task.task_name}"` : `Star "${task.task_name}"`}
            onClick={stop(() => toggleStar(task))}
          >
            {task.starred ? <MdStar /> : <MdStarBorder />}
          </button>
        </>
      )}
    </div>
  );
};

export default Task;
