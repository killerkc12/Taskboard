/* eslint-disable react/prop-types */
import React, { useRef, useState } from 'react';
import './TaskListInput.css';
import { AiOutlinePlus } from 'react-icons/ai';
import { addDoc, collection } from 'firebase/firestore';
import { auth, db } from '../../firebase/firebase';
import { inBackground } from '../../utils/write';

const TaskListInput = ({ board_id }) => {
    const [isInput, setIsInput] = useState(true);
    const taskListNameRef = useRef('');

    const SetInputText = (e) => {
        if (e.key === 'Enter' && e.target.value !== '') {
            AddNewTaskList();
        }
    };

    const AddNewTaskList = () => {
        if (taskListNameRef.current.value !== '') {
            const docRef = collection(db, 'TaskList');
            const data = {
                uid: auth.currentUser.uid,
            tasklist_name: taskListNameRef.current.value,
                board_id: board_id,
                createdOn: new Date()
            };
            taskListNameRef.current.value = '';
            setIsInput(true);
            inBackground(addDoc(docRef, data));
        }
    };

    return (
        <div className='tasklistinput__container' onClick={() => setIsInput(!isInput)}>
            {
                isInput ? 
                    (
                        <div className="tasklistinput__button">
                            <AiOutlinePlus />
                            <div className='tasklistinput__text'>
                                Add new list
                            </div>
                        </div>
                    ) :
                    (
                        <div className='tasklist__input_container'>
                            <div className="tasklist__inputbox__container">
                                <input 
                                    type="text" 
                                    className='tasklist__input' 
                                    placeholder='Title' 
                                    onKeyUp={(event) => SetInputText(event)}
                                    ref={taskListNameRef}
                                    autoFocus={true}
                                />
                            </div>
                            <AiOutlinePlus className='task__button' onClick={AddNewTaskList} />
                        </div>
                    )
            }
        
        </div>
    );
};

export default TaskListInput;
