"use client";
import { useState } from "react";
import { Afternoon } from "./WineEdition";
import dynamic from "next/dynamic";

const Planner = dynamic(() => import("@/components/Planner"), {
  ssr: false,
  loading: () => <div style={{ minHeight: "360px", padding: 28 }}>Loading the map…</div>,
});

export default function PlannerMount(props) {
  const [api, setApi] = useState(null);
  const embedded = Boolean(props?.embedded);
  if (props.edition) return (
    <div className={"atlas planner-shell" + (embedded ? " planner-shell-embedded" : "")}>
      <Afternoon edition={props.edition} api={api} />
      <Planner {...props} onReady={setApi} />
    </div>
  );
  return (
    <div className={embedded ? "planner-shell planner-shell-embedded" : "planner-shell"}>
      <Planner {...props} />
    </div>
  );
}
