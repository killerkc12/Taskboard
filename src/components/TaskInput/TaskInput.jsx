import React, { useRef, useState } from 'react';
import './TaskInput.css';
import { AiOutlinePlus, AiFillPlusCircle } from 'react-icons/ai';
import { addDoc, collection } from 'firebase/firestore';
import { auth, db } from '../../firebase/firebase';
import { inBackground } from '../../utils/write';

// eslint-disable-next-line react/prop-types
const TaskInput = ({ tasklist_id }) => {
    const [isHover, setHover] = useState(false);
    const [isInput, setIsInput] = useState(true);
    const taskNameRef = useRef('');

    const SetInputText = (e) => {
        if (e.key === 'Enter' && e.target.value !== '') {
            AddNewTask();
        }
    };

    const AddNewTask = () => {
        const docRef = collection(db, 'Task');
        const data = {
            uid: auth.currentUser.uid,
            task_name: taskNameRef.current.value,
            tasklist_id: tasklist_id,
            createdOn: new Date()
        };
        taskNameRef.current.value = '';
        setIsInput(true);
        inBackground(addDoc(docRef, data));
    };

    return (
        <div className="task__input_container task_button_text" 
            onMouseOut={() => setHover(false)} 
            onMouseMove={() => setHover(true)}
            onClick={() => setIsInput(!isInput)}
        >
            <div className="task__button__container">
                {   
                    !isHover && <AiOutlinePlus  className='task__button' />
                }
                {
                    isHover && <AiFillPlusCircle  className='task__button__circle' />
                }
            </div>
            {
                !isInput ?
                    (
                        <div className="task__inputbox__container">
                            <input type="text" className='task__input' placeholder='Title' onKeyUp={(event) => SetInputText(event)}
                                ref={taskNameRef}
                                autoFocus={true}
                            />
                        </div>
                    ) :
                    (
                        <div className="taskinput__button">
                            <div className='taskinput__text'>
                                Add a task
                            </div>
                        </div>
                    )
            }
        </div>
    );
};

export default TaskInput;
