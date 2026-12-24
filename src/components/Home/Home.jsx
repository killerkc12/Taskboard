import React, { useContext, useEffect, useMemo, useState } from "react";
import { UserContext } from "../../App";
import "./Home.css";
import TaskList from "../TaskList/TaskList";
import { collection, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { closestCorners, DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { MdDashboard, MdEventNote } from "react-icons/md";
import { auth, db } from "../../firebase/firebase";
import Navbar from "../Navbar/Navbar";
import TaskListInput from "../TaskListInput/TaskListInput";
import Loader from "../Loader/Loader";
import BoardPicker from "../BoardPicker/BoardPicker";
import Sidebar from "../Sidebar/Sidebar";
import TaskDetails from "../TaskDetails/TaskDetails";
import Upcoming from "../Upcoming/Upcoming";
import { saveOrder, sortForList, upcomingGroups } from "../../utils/tasks";

const readView = () => { try { return localStorage.getItem("tb_view") === "upcoming" ? "upcoming" : "board"; } catch { return "board"; } };

const Home = () => {
  const { state, dispatch } = useContext(UserContext);
  const boardId = state?.default_board;
  const [boards, setBoards] = useState([]);
  const [lists, setLists] = useState([]); // every list, on every board
  const [tasks, setTasks] = useState([]); // every task
  const [loaded, setLoaded] = useState({ lists: false, tasks: false });
  const [dragging, setDragging] = useState(null); // task being dragged, for the overlay
  const [menuOpen, setMenuOpen] = useState(false);
  const [openId, setOpenId] = useState(null); // task shown in the details panel
  const [view, setView] = useState(readView);

  const uid = state?.uid;
  useEffect(() => {
    if (!uid) return undefined;
    const mine = (c) => query(collection(db, c), where("uid", "==", auth.currentUser.uid));
    const offBoards = onSnapshot(mine("Board"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.createdOn?.seconds ?? 0) - (b.createdOn?.seconds ?? 0));
      setBoards(list);
    });
    const offLists = onSnapshot(mine("TaskList"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.createdOn > b.createdOn ? 1 : -1));
      setLists(list);
      setLoaded((l) => ({ ...l, lists: true }));
    });
    const offTasks = onSnapshot(mine("Task"), (snap) => {
      setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoaded((l) => ({ ...l, tasks: true }));
    });
    return () => { offBoards(); offLists(); offTasks(); };
  }, [uid]);

  const boardLists = lists.filter((l) => l.board_id === boardId);
  const tasksByList = useMemo(() => {
    const m = {};
    tasks.forEach((t) => (m[t.tasklist_id] ||= []).push(t));
    return m;
  }, [tasks]);
  const listById = useMemo(() => Object.fromEntries(lists.map((l) => [l.id, l])), [lists]);
  const openTask = tasks.find((t) => t.id === openId);
  const dueCount = useMemo(() => {
    const g = upcomingGroups(tasks.filter((t) => listById[t.tasklist_id]));
    return g[0].tasks.length + g[1].tasks.length; // overdue + today
  }, [tasks, listById]);

  // Close the panel if its task is deleted.
  useEffect(() => { if (openId && loaded.tasks && !openTask) setOpenId(null); }, [openId, openTask, loaded.tasks]);

  const changeView = (v) => { setView(v); try { localStorage.setItem("tb_view", v); } catch { /* ignore */ } };

  // Remember the chosen board on this device and in the user's profile.
  const switchBoard = async (id) => {
    if (view !== "board") changeView("board");
    if (!id || id === boardId) return;
    const next = { ...state, default_board: id };
    localStorage.setItem("user", JSON.stringify(next));
    dispatch({ type: "USER", payload: next });
    await updateDoc(doc(db, "User", state.uid), { default_board: id });
  };

  // A small movement threshold keeps clicks working; on touch screens press and hold
  // briefly to start dragging so scrolling still works.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Drop on a task: put it there (same list = reorder, other list = move). Drop on a list's empty space: move to its end.
  const onDragEnd = async ({ active, over }) => {
    setDragging(null);
    const task = active.data.current?.task;
    if (!task || !over || over.id === task.id) return;
    const overTask = over.data.current?.type === "task" ? over.data.current.task : null;
    const targetId = overTask ? overTask.tasklist_id : over.id;
    const target = listById[targetId];
    if (!target) return;
    const visible = (listId) => sortForList((tasksByList[listId] || []).filter((t) => !t.isCompleted), listById[listId]?.sort || "due");
    let next;
    if (targetId === task.tasklist_id) {
      if (!overTask) return;
      const now = visible(targetId);
      const from = now.findIndex((t) => t.id === task.id);
      const to = now.findIndex((t) => t.id === overTask.id);
      if (from < 0 || to < 0 || from === to) return;
      next = arrayMove(now, from, to);
    } else {
      const now = visible(targetId);
      const at = overTask ? now.findIndex((t) => t.id === overTask.id) : now.length;
      next = [...now.slice(0, at), task, ...now.slice(at)];
    }
    await saveOrder(targetId, next, task);
  };

  const currentBoard = boards.find((b) => b.id === boardId);
  const isLoading = !loaded.lists || !loaded.tasks;

  return (
    <div className="main__container">
      {state?.uid && <Navbar onMenu={() => setMenuOpen(true)} boards={boards} onSwitch={switchBoard} />}
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} boards={boards} currentId={boardId} onSwitch={switchBoard} />
      <div className="home__container">
        <div className="board_container">
          {view === "board" ? <BoardPicker boards={boards} current={currentBoard} onSwitch={switchBoard} /> : <h1 className="home__title">Upcoming</h1>}
          <div className="viewtabs" role="tablist" aria-label="View">
            <button type="button" role="tab" aria-selected={view === "board"} className={view === "board" ? "is-active" : ""} onClick={() => changeView("board")}>
              <MdDashboard /> Board
            </button>
            <button type="button" role="tab" aria-selected={view === "upcoming"} className={view === "upcoming" ? "is-active" : ""} onClick={() => changeView("upcoming")}>
              <MdEventNote /> Upcoming
              {dueCount > 0 && <em aria-label={`${dueCount} due today or overdue`}>{dueCount}</em>}
            </button>
          </div>
        </div>

        {isLoading ? (
          <Loader />
        ) : view === "upcoming" ? (
          <Upcoming tasks={tasks} lists={lists} boards={boards} onOpen={(t) => setOpenId(t.id)} onSwitchBoard={switchBoard} />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={({ active }) => setDragging(active.data.current?.task || null)}
            onDragCancel={() => setDragging(null)}
            onDragEnd={onDragEnd}
          >
            <div className="home__tasklist">
              {boardLists.length === 0 && (
                <div className="home__empty">
                  <h2>This board has no lists yet</h2>
                  <p>Lists are columns like &ldquo;To do&rdquo;, &ldquo;This week&rdquo; or &ldquo;Waiting on&rdquo;. Add your first one to start.</p>
                </div>
              )}
              {boardLists.map((item) => (
                <TaskList key={item.id} taskList={item} tasks={tasksByList[item.id] || []} onOpen={(t) => setOpenId(t.id)} />
              ))}
              <TaskListInput board_id={boardId} />
            </div>
            <DragOverlay dropAnimation={null}>
              {dragging ? <div className="task__drag-overlay">{dragging.task_name}</div> : null}
            </DragOverlay>
          </DndContext>
        )}
      </div>
      {openTask && <TaskDetails key={openTask.id} task={openTask} lists={lists} boards={boards} onClose={() => setOpenId(null)} />}
    </div>
  );
};

export default Home;
