"use client";

import { hasGlobalLeadAccess } from "@/lib/lead-access";
import { useMemo, useState } from "react";
import { enquiryTeams, leadPriorities, leadStatuses, type EnquiryTeam, type LeadPriority, type LeadStatus } from "@/lib/lead-options";
import type { LeadRecord } from "@/lib/leads";
import type { AdminUser } from "@/lib/admin-users";

const title=(value:string|undefined)=>value?.replaceAll("_"," ").replaceAll("-"," ").replace(/\b\w/g,(letter)=>letter.toUpperCase())||"Not provided";
const localDate=(value:string|undefined)=>value?new Date(value).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—";
const inputDate=(value:string|undefined)=>value?new Date(value).toISOString().slice(0,16):"";

export function LeadTable({initial,type,currentUser}:{initial:LeadRecord[];type:"enquiries"|"tds-downloads";currentUser:AdminUser}){
  const [leads,setLeads]=useState(initial);const [query,setQuery]=useState("");const [status,setStatus]=useState("all");const [team,setTeam]=useState("all");const [selected,setSelected]=useState<LeadRecord|null>(null);const [activities,setActivities]=useState<Array<{id:string;created_at:string;actor_name:string;action:string}>>([]);const [saving,setSaving]=useState(false);const [message,setMessage]=useState("");
  const isEnquiry=type==="enquiries";
  const filtered=useMemo(()=>leads.filter((lead)=>(status==="all"||lead.status===status)&&(team==="all"||lead.assigned_team===team)&&Object.values(lead).join(" ").toLowerCase().includes(query.toLowerCase())),[leads,query,status,team]);

  async function save(lead:LeadRecord){
    setSaving(true);setMessage("");
    const payload:Record<string,string|undefined>={status:lead.status,notes:lead.notes};
    if(isEnquiry){payload.priority=lead.priority||"normal";payload.assigned_team=lead.assigned_team||"customer-care";payload.assigned_to=lead.assigned_to;payload.next_follow_up=lead.next_follow_up;payload.last_contacted_at=lead.last_contacted_at;}
    const response=await fetch(`/api/admin/leads/${type}/${lead.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const data=await response.json();
    if(response.ok){setLeads((current)=>current.map((item)=>item.id===lead.id?data.lead:item));setSelected(data.lead);setMessage("Changes saved.");}else setMessage(data.error||"Unable to save changes.");
    setSaving(false);
  }
  async function openLead(lead:LeadRecord){setSelected(lead);setMessage("");setActivities([]);const response=await fetch(`/api/admin/leads/${type}/${lead.id}`);if(response.ok){const data=await response.json();setActivities(data.activities||[]);}}

  return <>
    <div className={`admin-tools ${isEnquiry?"with-team":""}`}>
      <input type="search" value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Search name, mobile, product…" aria-label="Search leads"/>
      <select value={status} onChange={(event)=>setStatus(event.target.value)} aria-label="Filter by status"><option value="all">All statuses</option>{leadStatuses.map((item)=><option key={item} value={item}>{title(item)}</option>)}</select>
      {isEnquiry&&<select value={team} onChange={(event)=>setTeam(event.target.value)} aria-label="Filter by team"><option value="all">All teams</option>{enquiryTeams.map((item)=><option key={item} value={item}>{title(item)}</option>)}</select>}
      {hasGlobalLeadAccess(currentUser) && <a href={`/api/admin/export/${type}`}>Export CSV ↓</a>}
    </div>
    <div className="lead-count">{filtered.length} record{filtered.length===1?"":"s"}</div>
    <div className="lead-table">
      <div className="lead-head"><span>Date</span><span>Name</span><span>{isEnquiry?"Category":"Mobile"}</span><span>{isEnquiry?"Owner / application":"Product"}</span><span>Status</span></div>
      {filtered.map((lead)=><button className="lead-row" key={lead.id} onClick={()=>openLead(lead)}>
        <span>{localDate(lead.created_at)}</span><strong>{lead.name}</strong><span>{isEnquiry?title(lead.enquiry_category):lead.mobile}</span>
        <span>{isEnquiry?<><small>{title(lead.assigned_team)} · {title(lead.priority)}</small>{lead.application}</>:lead.product_slug}</span>
        <span className={`status ${lead.status}`}>{title(lead.status)}</span>
      </button>)}
      {!filtered.length&&<p className="admin-empty">No records match these filters.</p>}
    </div>
    {selected&&<div className="lead-drawer">
      <button className="drawer-close" onClick={()=>setSelected(null)} aria-label="Close">×</button><span className="admin-kicker">Lead detail · {selected.id.slice(0,8)}</span><h2>{selected.name}</h2>
      <dl>{Object.entries(selected).filter(([key])=>!["id","notes","status","priority","assigned_team","assigned_to","next_follow_up","last_contacted_at"].includes(key)).map(([key,value])=><div key={key}><dt>{title(key)}</dt><dd>{key.endsWith("_at")?localDate(value):value||"Not provided"}</dd></div>)}</dl>
      <div className="lead-workflow-grid">
        <label>Status<select disabled={currentUser.role==="viewer"} value={selected.status} onChange={(event)=>setSelected({...selected,status:event.target.value as LeadStatus})}>{leadStatuses.map((item)=><option key={item} value={item}>{title(item)}</option>)}</select></label>
        {isEnquiry&&<>
          <label>Priority<select disabled={currentUser.role==="viewer"} value={selected.priority||"normal"} onChange={(event)=>setSelected({...selected,priority:event.target.value as LeadPriority})}>{leadPriorities.map((item)=><option key={item} value={item}>{title(item)}</option>)}</select></label>
          <label>Assigned team<select disabled={currentUser.role==="viewer"||currentUser.role==="agent"} value={selected.assigned_team||"customer-care"} onChange={(event)=>setSelected({...selected,assigned_team:event.target.value as EnquiryTeam})}>{enquiryTeams.map((item)=><option key={item} value={item}>{title(item)}</option>)}</select></label>
          <label>Assigned person<input disabled={currentUser.role==="viewer"} value={selected.assigned_to||""} onChange={(event)=>setSelected({...selected,assigned_to:event.target.value})} placeholder="Name or email"/></label>
          <label>Next follow-up<input disabled={currentUser.role==="viewer"} type="datetime-local" value={inputDate(selected.next_follow_up)} onChange={(event)=>setSelected({...selected,next_follow_up:event.target.value})}/></label>
        </>}
      </div>
      <label>Internal notes<textarea disabled={currentUser.role==="viewer"} value={selected.notes||""} onChange={(event)=>setSelected({...selected,notes:event.target.value})} placeholder="Add call notes, requirements and next steps."/></label>
      {currentUser.role!=="viewer"?<button className="admin-save" onClick={()=>save(selected)} disabled={saving}>{saving?"Saving…":"Save changes →"}</button>:<p className="admin-readonly">Your account has read-only access.</p>}<p className="admin-save-message" role="status">{message}</p>
      <section className="lead-activity"><h3>Activity history</h3>{activities.length?activities.map((activity)=><div key={activity.id}><strong>{title(activity.action)}</strong><span>{activity.actor_name} · {new Date(activity.created_at).toLocaleString("en-IN")}</span></div>):<p>No recorded changes yet.</p>}</section>
    </div>}
  </>;
}
