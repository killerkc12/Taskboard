/* eslint-disable react/prop-types */
import React from "react";
import { BsCircle } from "react-icons/bs";
import { MdChecklist, MdEventAvailable, MdStar, MdStarBorder } from "react-icons/md";
import { describeDue } from "../../utils/dueDate";
import { subtaskProgress, toggleDone, toggleStar, upcomingGroups } from "../../utils/tasks";
import "./Upcoming.css";

/** Everything with a due date across all boards, grouped: overdue, today, tomorrow, next 7 days, later. */
const Upcoming = ({ tasks, lists, boards, onOpen, onSwitchBoard }) => {
  const listById = Object.fromEntries(lists.map((l) => [l.id, l]));
  const boardById = Object.fromEntries(boards.map((b) => [b.id, b]));
  // Only tasks whose list still exists.
  const groups = upcomingGroups(tasks.filter((t) => listById[t.tasklist_id]));
  const total = groups.reduce((n, g) => n + g.tasks.length, 0);

  if (total === 0) {
    return (
      <div className="upcoming__empty">
        <MdEventAvailable />
        <h2>Nothing due</h2>
        <p>Tasks with a due date show up here, from every board. Open a task and pick a date to plan it.</p>
      </div>
    );
  }

  return (
    <div className="upcoming">
      {groups.filter((g) => g.tasks.length).map((g) => (
        <section key={g.id} className={`upcoming__group upcoming__group--${g.id}`}>
          <h2>
            {g.title} <span>{g.tasks.length}</span>
          </h2>
          <ul>
            {g.tasks.map((t) => {
              const list = listById[t.tasklist_id];
              const board = boardById[list.board_id];
              const due = describeDue(t.due_date);
              const progress = subtaskProgress(t);
              return (
                <li key={t.id}>
                  <div className="upcoming__row" role="button" tabIndex={0} onClick={() => onOpen(t)} onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && onOpen(t)}>
                    <button
                      type="button"
                      className="upcoming__check"
                      aria-label={`Mark "${t.task_name}" as done`}
                      onClick={(e) => { e.stopPropagation(); toggleDone(t); }}
                    >
                      <BsCircle />
                    </button>
                    <div className="upcoming__text">
                      <span className="upcoming__name">{t.task_name}</span>
                      <span className="upcoming__where">
                        <button
                          type="button"
                          className="upcoming__link"
                          onClick={(e) => { e.stopPropagation(); onSwitchBoard(board?.id); }}
                          title="Open this board"
                        >
                          {board?.board_name || "Board"}
                        </button>
                        {" · "}{list.tasklist_name}
                        {progress && <span className="upcoming__sub"><MdChecklist />{progress.done}/{progress.total}</span>}
                      </span>
                    </div>
                    {g.id !== "today" && g.id !== "tomorrow" && due && <span className={`task__due task__due--${due.tone}`}>{due.label}</span>}
                    <button
                      type="button"
                      className={`upcoming__star${t.starred ? " is-on" : ""}`}
                      aria-pressed={!!t.starred}
                      aria-label={t.starred ? `Unstar "${t.task_name}"` : `Star "${t.task_name}"`}
                      onClick={(e) => { e.stopPropagation(); toggleStar(t); }}
                    >
                      {t.starred ? <MdStar /> : <MdStarBorder />}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
};

export default Upcoming;
