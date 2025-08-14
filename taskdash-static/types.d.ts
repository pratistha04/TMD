export interface Project {
	id: string;
	name: string;
	color: string;
	createdAt: string;
}

export type TaskStatus = 'todo' | 'inprogress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
	id: string;
	title: string;
	description: string;
	projectId: string;
	status: TaskStatus;
	priority: TaskPriority;
	dueDateISO: string | null;
	createdAt: string;
	updatedAt: string;
	completedAt: string | null;
}

export interface Goal {
	id: string;
	title: string;
	projectId: string | null;
	target: number;
	progress: number;
}

export interface Reminder {
	id: string;
	taskId: string;
	dueDateISO: string;
	message: string;
}