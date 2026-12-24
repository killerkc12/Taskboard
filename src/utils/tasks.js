// Ordering, sorting and small write helpers shared by the board, the details panel and Upcoming.
import { deleteDoc, deleteField, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { sortOpenTasks, toKey } from './dueDate';

/** A list's sort mode: 'custom' (your drag order), 'due' (due date first) or 'newest'. Old lists have none: 'due'. */
export const SORTS = [
    { value: 'custom', label: 'My order' },
    { value: 'due', label: 'Due date' },
    { value: 'newest', label: 'Newest first' },
];

const created = (t) => t.createdOn?.seconds ?? (t.createdOn instanceof Date ? t.createdOn.getTime() / 1000 : 0);

/** Where a task sits in "My order": its saved position, or newest-first for tasks never moved. */
export const orderOf = (t) => (typeof t.order === 'number' ? t.order : -created(t));

/** Open tasks in the order the list shows them: starred first, then by the list's sort mode. */
export function sortForList(tasks, mode = 'due') {
    const by = mode === 'custom' ? (a, b) => orderOf(a) - orderOf(b)
        : mode === 'newest' ? (a, b) => created(b) - created(a)
            : sortOpenTasks;
    return [...tasks].sort((a, b) => (b.starred ? 1 : 0) - (a.starred ? 1 : 0) || by(a, b));
}

/** A new task goes to the top of "My order". */
export const newTaskOrder = () => -Date.now() / 1000;

/**
 * Saves a list's tasks in the given order (and moves `moved` into that list). Every task gets a
 * clean position, so the order stays put whatever sort the list had before.
 */
export async function saveOrder(listId, orderedTasks, moved) {
    const batch = writeBatch(db);
    orderedTasks.forEach((t, i) => {
        const patch = { order: i };
        if (moved && t.id === moved.id && moved.tasklist_id !== listId) patch.tasklist_id = listId;
        batch.update(doc(db, 'Task', t.id), patch);
    });
    batch.update(doc(db, 'TaskList', listId), { sort: 'custom' });
    await batch.commit();
}

export const updateTask = (id, patch) => updateDoc(doc(db, 'Task', id), patch);
export const deleteTask = (id) => deleteDoc(doc(db, 'Task', id));
export const setDue = (id, value) => updateTask(id, { due_date: value || deleteField() });
export const toggleDone = (t) => updateTask(t.id, { isCompleted: !t.isCompleted });
export const toggleStar = (t) => updateTask(t.id, { starred: !t.starred });

const inDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return toKey(d); };
export const QUICK_DUE = [
    { label: 'Today', value: () => inDays(0) },
    { label: 'Tomorrow', value: () => inDays(1) },
    { label: 'Next week', value: () => inDays(7) },
];

/** Groups for the Upcoming view, in order. Tasks without a due date are left out. */
export function upcomingGroups(tasks, now = new Date()) {
    const key = (n) => { const d = new Date(now); d.setDate(d.getDate() + n); return toKey(d); };
    const today = key(0), tomorrow = key(1), week = key(7);
    const groups = [
        { id: 'overdue', title: 'Overdue', test: (d) => d < today },
        { id: 'today', title: 'Today', test: (d) => d === today },
        { id: 'tomorrow', title: 'Tomorrow', test: (d) => d === tomorrow },
        { id: 'week', title: 'Next 7 days', test: (d) => d > tomorrow && d <= week },
        { id: 'later', title: 'Later', test: (d) => d > week },
    ].map((g) => ({ ...g, tasks: [] }));
    tasks
        .filter((t) => !t.isCompleted && t.due_date)
        .sort((a, b) => a.due_date.localeCompare(b.due_date) || (b.starred ? 1 : 0) - (a.starred ? 1 : 0))
        .forEach((t) => groups.find((g) => g.test(t.due_date))?.tasks.push(t));
    return groups;
}

/** "2/5" for a task's subtasks, or null if it has none. */
export function subtaskProgress(t) {
    const subs = Array.isArray(t.subtasks) ? t.subtasks : [];
    if (!subs.length) return null;
    return { done: subs.filter((s) => s.done).length, total: subs.length };
}
