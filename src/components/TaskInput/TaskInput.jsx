import React, { useState } from 'react';
import './TaskInput.css';
import { AiOutlinePlus } from 'react-icons/ai';
import { addDoc, collection } from 'firebase/firestore';
import { auth, db } from '../../firebase/firebase';
import { newTaskOrder } from '../../utils/tasks';

// "Add a task": click to type, Enter adds it and stays open for the next one, Escape closes.
// eslint-disable-next-line react/prop-types
const TaskInput = ({ tasklist_id }) => {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');

    const add = async () => {
        const task_name = name.trim();
        if (!task_name) return;
        setName('');
        await addDoc(collection(db, 'Task'), {
            uid: auth.currentUser.uid,
            task_name,
            tasklist_id,
            order: newTaskOrder(),
            createdOn: new Date(),
        });
    };

    if (!open) {
        return (
            <button type="button" className="task__input_container task_button_text" onClick={() => setOpen(true)}>
                <AiOutlinePlus className="task__button" />
                <span className="taskinput__text">Add a task</span>
            </button>
        );
    }
    return (
        <div className="task__input_container is-open">
            <AiOutlinePlus className="task__button" />
            <input
                type="text"
                className="task__input"
                placeholder="Task name, then Enter"
                aria-label="New task name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') add();
                    if (e.key === 'Escape') { setName(''); setOpen(false); }
                }}
                onBlur={() => { if (!name.trim()) setOpen(false); }}
                autoFocus
            />
        </div>
    );
};

export default TaskInput;
