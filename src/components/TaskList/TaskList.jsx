/* eslint-disable react/prop-types */
import {
  collection,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
  deleteField,
} from "firebase/firestore";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import React, { useState } from "react";
import { auth, db } from "../../firebase/firebase";
import { SORTS } from "../../utils/tasks";
import Task from "../Task/Task";
import TaskInput from "../TaskInput/TaskInput";
import "./TaskList.css";
import { sortForList } from "../../utils/tasks";
import { BsThreeDotsVertical } from "react-icons/bs";
import Popup from "reactjs-popup";
import { MdDelete, MdDoneAll, MdSort } from "react-icons/md";
import { doc } from "firebase/firestore";
import { MdBrush, MdCheck, MdColorize } from "react-icons/md";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";

// True for light list colours (e.g. yellow), where dark text reads better than white.
const isLightColor = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.35;
};

const TaskList = ({ taskList, tasks, onOpen }) => {
  const [showCompleted, setShowCompleted] = useState(false);
  const sort = taskList.sort || "due";
  const open = sortForList(tasks.filter((t) => !t.isCompleted), sort);
  const completed = tasks.filter((t) => t.isCompleted);
  // The whole list is a drop target for tasks dragged from other lists (and onto its empty space).
  const { setNodeRef, isOver } = useDroppable({ id: taskList.id, data: { type: "list", listId: taskList.id } });

  return (
    <div
      ref={setNodeRef}
      className={`tasklist__container${isOver ? " is-drop-target" : ""}${isLightColor(taskList.color) ? " is-light" : ""}${taskList.color ? "" : " no-color"}`}
      style={{ backgroundColor: taskList.color }}
    >
      <div className="tasklist__header">
        <div className="tasklist__header__name">
          <span>
            {taskList.tasklist_name}
            {open.length > 0 && <em className="tasklist__count">{open.length}</em>}
          </span>
          <Popup
            trigger={
              <button type="button" className="task__options" aria-label={`Options for ${taskList.tasklist_name}`}>
                <BsThreeDotsVertical />
              </button>
            }
            position="bottom right"
            on="click"
            closeOnDocumentClick
            contentStyle={{ padding: 0, border: "none", background: "transparent", boxShadow: "none" }}
            arrow={false}
          >
            <MenuOptions taskList={taskList} completed={completed} />
          </Popup>
        </div>
        {sort !== "due" && <div className="tasklist__sortnote">Sorted: {SORTS.find((s) => s.value === sort)?.label}</div>}
      </div>

      <div className="tasklist__tasks">
        <TaskInput tasklist_id={taskList.id} />
        <SortableContext items={open.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {open.map((item) => (
            <Task key={item.id} task={item} onOpen={onOpen} />
          ))}
        </SortableContext>
        {open.length === 0 && (
          <p className="tasklist__empty">{completed.length ? "All done here. 🎉" : "No tasks yet. Add one above, or drag one here."}</p>
        )}
        {completed.length > 0 && (
          <>
            <button type="button" className="tasklist_completed_container" aria-expanded={showCompleted} onClick={() => setShowCompleted(!showCompleted)}>
              <span className="tasklist_completed">Completed ({completed.length})</span>
              {showCompleted ? <IoIosArrowUp className="up_arrow" /> : <IoIosArrowDown className="down_arrow" />}
            </button>
            {showCompleted && completed.map((item) => <Task key={item.id} task={item} onOpen={onOpen} />)}
          </>
        )}
      </div>
    </div>
  );
};

// Muted colours that keep white text readable on the dark theme.
const LIST_COLORS = [
  "#3b4252", "#1e3a5f", "#2b2f6b", "#3b2361", "#5c1a3a", "#6b1d1d",
  "#6b2f12", "#5c3d0e", "#4a4a1f", "#1f4d2b", "#134e4a", "#164e63",
];

const MenuOptions = (props) => {
  const current = props.taskList.color;

  // Deleting a list also deletes its tasks, so none are left behind.
  const DeleteTask = async (id) => {
    if (!window.confirm(`Delete "${props.taskList.tasklist_name}" and its tasks?`)) return;
    const tasks = await getDocs(query(collection(db, "Task"), where("uid", "==", auth.currentUser.uid), where("tasklist_id", "==", id)));
    const batch = writeBatch(db);
    tasks.docs.forEach((t) => batch.delete(t.ref));
    batch.delete(doc(db, "TaskList", id));
    await batch.commit();
  };

  const SetListColor = async (color) => {
    await updateDoc(doc(db, "TaskList", props.taskList.id), { color: color || deleteField() });
  };

  const isCustom = !!current && !LIST_COLORS.includes(current.toLowerCase());
  const sort = props.taskList.sort || "due";

  const SetSort = (value) => updateDoc(doc(db, "TaskList", props.taskList.id), { sort: value });

  const ClearCompleted = async () => {
    if (!props.completed.length) return;
    if (!window.confirm(`Delete ${props.completed.length} completed task${props.completed.length === 1 ? "" : "s"}?`)) return;
    const batch = writeBatch(db);
    props.completed.forEach((t) => batch.delete(doc(db, "Task", t.id)));
    await batch.commit();
  };

  return (
    <div className="menu menu--list">
      <p className="menu-color__title"><MdSort className="menu-icon" />Sort by</p>
      <div className="menu-sort" role="group" aria-label="Sort tasks by">
        {SORTS.map((s) => (
          <button key={s.value} type="button" className={`menu-due__chip${sort === s.value ? " is-active" : ""}`} aria-pressed={sort === s.value} onClick={() => SetSort(s.value)}>
            {s.label}
          </button>
        ))}
      </div>
      <p className="menu-sort__hint">Starred tasks always stay on top. Dragging a task switches to My order.</p>
      <p className="menu-color__title"><MdBrush className="menu-icon" />List colour</p>
      <div className="menu-color__grid">
        <button
          type="button"
          className={`menu-color__swatch menu-color__swatch--default${!current ? " is-active" : ""}`}
          title="Default"
          aria-label="Default colour"
          onClick={() => SetListColor(null)}
        >
          {!current && <MdCheck />}
        </button>
        {LIST_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className={`menu-color__swatch${current?.toLowerCase() === c ? " is-active" : ""}`}
            style={{ background: c }}
            aria-label={`Colour ${c}`}
            onClick={() => SetListColor(c)}
          >
            {current?.toLowerCase() === c && <MdCheck />}
          </button>
        ))}
        <label
          className={`menu-color__swatch menu-color__swatch--custom${isCustom ? " is-active" : ""}`}
          style={isCustom ? { background: current } : undefined}
          title="Custom colour"
        >
          {isCustom ? <MdCheck /> : <MdColorize />}
          <input
            type="color"
            aria-label="Custom colour"
            value={current || "#292a2f"}
            onChange={(e) => SetListColor(e.target.value)}
          />
        </label>
      </div>
      {props.completed.length > 0 && (
        <div className="menu-item" onClick={ClearCompleted}>
          <MdDoneAll className="menu-icon" />
          Delete completed ({props.completed.length})
        </div>
      )}
      <div className="menu-item menu-item--danger" onClick={() => DeleteTask(props.taskList.id)}>
        <MdDelete className="menu-icon" />
        Delete list
      </div>
    </div>
  );
};

export default TaskList;
