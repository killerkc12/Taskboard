/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from "react";
import { deleteField } from "firebase/firestore";
import { BsCircle } from "react-icons/bs";
import { MdAdd, MdCheckCircle, MdClose, MdDelete, MdEvent, MdStar, MdStarBorder } from "react-icons/md";
import { describeDue } from "../../utils/dueDate";
import { deleteTask, QUICK_DUE, setDue, toggleDone, toggleStar, updateTask } from "../../utils/tasks";
import "./TaskDetails.css";

const newId = () => Math.random().toString(36).slice(2, 10);

/** Side panel (full screen on phones) to edit one task: name, star, due date, list, notes and subtasks. */
const TaskDetails = ({ task, lists, boards, onClose }) => {
  const panel = useRef(null);
  const [name, setName] = useState(task.task_name);
  const [notes, setNotes] = useState(task.notes || "");
  const [newSub, setNewSub] = useState("");

  // Pick up changes made elsewhere (another tab, or the board) unless you're typing in that box.
  useEffect(() => { if (document.activeElement?.dataset.field !== "name") setName(task.task_name); }, [task.task_name]);
  useEffect(() => { if (document.activeElement?.dataset.field !== "notes") setNotes(task.notes || ""); }, [task.notes]);

  // Escape closes; focus moves into the panel when it opens.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const saveName = () => {
    const v = name.trim();
    if (!v) return setName(task.task_name);
    if (v !== task.task_name) updateTask(task.id, { task_name: v });
  };
  const saveNotes = () => {
    if (notes !== (task.notes || "")) updateTask(task.id, { notes: notes.trim() ? notes : deleteField() });
  };

  const subs = Array.isArray(task.subtasks) ? task.subtasks : [];
  const setSubs = (next) => updateTask(task.id, { subtasks: next.length ? next : deleteField() });
  const addSub = () => {
    const text = newSub.trim();
    if (!text) return;
    setNewSub("");
    setSubs([...subs, { id: newId(), text, done: false }]);
  };

  const due = describeDue(task.due_date);
  const done = !!task.isCompleted;
  const boardName = (id) => boards.find((b) => b.id === id)?.board_name || "Board";
  const boardsWithLists = boards
    .map((b) => ({ ...b, lists: lists.filter((l) => l.board_id === b.id) }))
    .filter((b) => b.lists.length);

  return (
    <div className="details" role="dialog" aria-modal="true" aria-label={`Task: ${task.task_name}`}>
      <div className="details__backdrop" onClick={onClose} />
      <div className="details__panel" ref={panel} tabIndex={-1}>
        <div className="details__top">
          <button type="button" className={`details__done${done ? " is-done" : ""}`} onClick={() => toggleDone(task)}>
            {done ? <MdCheckCircle /> : <BsCircle />}
            {done ? "Completed" : "Mark done"}
          </button>
          <button
            type="button"
            className={`details__icon details__star${task.starred ? " is-on" : ""}`}
            aria-pressed={!!task.starred}
            aria-label={task.starred ? "Unstar" : "Star"}
            title={task.starred ? "Starred: stays at the top of its list" : "Star to keep it at the top"}
            onClick={() => toggleStar(task)}
          >
            {task.starred ? <MdStar /> : <MdStarBorder />}
          </button>
          <button type="button" className="details__icon" aria-label="Close" onClick={onClose}>
            <MdClose />
          </button>
        </div>

        <textarea
          className={`details__name${done ? " is-done" : ""}`}
          data-field="name"
          aria-label="Task name"
          rows={1}
          value={name}
          onChange={(e) => setName(e.target.value.replace(/\n/g, " "))}
          onBlur={saveName}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
        />

        <section className="details__section">
          <h3><MdEvent /> Due date {due && <span className={`task__due task__due--${due.tone}`}>{due.label}</span>}</h3>
          <div className="details__chips">
            {QUICK_DUE.map((q) => {
              const v = q.value();
              return (
                <button key={q.label} type="button" className={`details__chip${task.due_date === v ? " is-active" : ""}`} onClick={() => setDue(task.id, v)}>
                  {q.label}
                </button>
              );
            })}
            <input type="date" className="details__date" aria-label="Pick a due date" value={task.due_date || ""} onChange={(e) => setDue(task.id, e.target.value)} />
            {task.due_date && (
              <button type="button" className="details__chip details__chip--ghost" onClick={() => setDue(task.id, "")}>
                Clear
              </button>
            )}
          </div>
        </section>

        <section className="details__section">
          <h3>List</h3>
          <select className="details__select" aria-label="Move to list" value={task.tasklist_id} onChange={(e) => updateTask(task.id, { tasklist_id: e.target.value })}>
            {boardsWithLists.map((b) => (
              <optgroup key={b.id} label={boardName(b.id)}>
                {b.lists.map((l) => (
                  <option key={l.id} value={l.id}>{l.tasklist_name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </section>

        <section className="details__section">
          <h3>Notes</h3>
          <textarea
            className="details__notes"
            data-field="notes"
            placeholder="Add details, links or anything to remember"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={saveNotes}
            rows={4}
          />
        </section>

        <section className="details__section">
          <h3>
            Subtasks
            {subs.length > 0 && <span className="details__count">{subs.filter((s) => s.done).length}/{subs.length}</span>}
          </h3>
          {subs.length > 0 && (
            <div className="details__progress" aria-hidden="true">
              <span style={{ width: `${(subs.filter((s) => s.done).length / subs.length) * 100}%` }} />
            </div>
          )}
          <ul className="details__subs">
            {subs.map((s) => (
              <li key={s.id} className={s.done ? "is-done" : ""}>
                <button
                  type="button"
                  className="details__subcheck"
                  aria-label={s.done ? `Mark "${s.text}" as not done` : `Mark "${s.text}" as done`}
                  onClick={() => setSubs(subs.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
                >
                  {s.done ? <MdCheckCircle /> : <BsCircle />}
                </button>
                <span>{s.text}</span>
                <button type="button" className="details__icon details__subdel" aria-label={`Delete subtask "${s.text}"`} onClick={() => setSubs(subs.filter((x) => x.id !== s.id))}>
                  <MdClose />
                </button>
              </li>
            ))}
          </ul>
          <div className="details__addsub">
            <MdAdd />
            <input
              type="text"
              placeholder="Add a subtask, then Enter"
              aria-label="New subtask"
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSub()}
            />
          </div>
        </section>

        <div className="details__footer">
          <span>
            {task.createdOn?.seconds > 1e9 ? `Added ${new Date(task.createdOn.seconds * 1000).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}` : ""}
          </span>
          <button
            type="button"
            className="details__delete"
            onClick={() => { if (window.confirm(`Delete "${task.task_name}"?`)) { deleteTask(task.id); onClose(); } }}
          >
            <MdDelete /> Delete task
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskDetails;
