export type OfficeTaskState = "pending" | "in_progress" | "completed";
export type OfficeTask = {
  id: string; title: string; due_on: string | null; status: OfficeTaskState;
  assignee_email: string; assignee_user_id: string;
};
export type OfficeDesk = {
  key: string; label: string; mine: boolean;
  status: OfficeTaskState | "empty"; tasks: OfficeTask[];
  counts: Record<OfficeTaskState, number>;
};
export const officeStatusLabels = {pending:"Pendiente",in_progress:"En curso",completed:"Terminada",empty:"Sin tareas asignadas"} as const;
const order: Record<OfficeTaskState, number> = { in_progress: 0, pending: 1, completed: 2 };

export function officeDesks(tasks: OfficeTask[], members: string[], viewerId: string, viewerEmail: string, owner: boolean): OfficeDesk[] {
  const me = viewerEmail.trim().toLowerCase();
  const desks = new Map<string, OfficeDesk>();
  function get(key: string, mine: boolean) {
    let d=desks.get(key);
    if (!d) {
      d={key,label:mine?"Mi escritorio":key,mine,status:"empty",tasks:[],counts:{pending:0,in_progress:0,completed:0}};
      desks.set(key,d);
    }
    return d;
  }
  get(me||"self",true);
  if (owner) for (const email of members) if (email) get(email.trim().toLowerCase(),email.trim().toLowerCase()===me);
  for (const task of tasks) {
    const mine=task.assignee_user_id===viewerId;
    if ((!owner && !mine) || !Object.hasOwn(order,task.status)) continue;
    const email=task.assignee_email.trim().toLowerCase();
    const desk=get(mine ? me||"self" : email,mine);
    desk.tasks.push(task);
    desk.counts[task.status]++;
  }
  for (const d of desks.values()) {
    d.tasks.sort((a,b)=>order[a.status]-order[b.status] || (a.due_on??"9999").localeCompare(b.due_on??"9999"));
    d.status=d.counts.in_progress?"in_progress":d.counts.pending?"pending":d.counts.completed?"completed":"empty";
  }
  return [...desks.values()].sort((a,b)=>Number(b.mine)-Number(a.mine)||a.label.localeCompare(b.label,"es"));
}

export function studioTeamTaskUrl(base:string,status:OfficeTaskState,email?:string){
  const query = new URLSearchParams({estado:status});
  if(email) query.set("integrante",email);
  return base+"/equipo?"+query.toString();
}
