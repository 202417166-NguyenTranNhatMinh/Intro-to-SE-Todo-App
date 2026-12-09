import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useTasks } from "./hooks/useTasks";

type TasksState = ReturnType<typeof useTasks>;

const TasksContext = createContext<TasksState | null>(null);

export function TasksProvider({ children }: { children: ReactNode }) {
  const tasksState = useTasks();

  return (
    <TasksContext.Provider value={tasksState}>
      {children}
    </TasksContext.Provider>
  );
}

export function useSharedTasks(): TasksState {
  const context = useContext(TasksContext);
  if (!context) {
    throw new Error("useSharedTasks must be used inside TasksProvider");
  }
  return context;
}
