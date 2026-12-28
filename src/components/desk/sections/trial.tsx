"use client";

import dynamic from "next/dynamic";

/**
 * What's on trial in the sections, each with its own buttons along the bottom to
 * switch between the candidates. Only in development: a build leaves all of it
 * out (each is asked for in a branch that's dropped, so none of it's ever
 * bundled), and these are null.
 */

export const AboutTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./next/AboutTrial").then((m) => m.AboutTrial)) : null;
export const ProjectPageTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/projects/Onward").then((m) => m.Onward)) : null;
export const SkillsTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/skills/SkillsWays").then((m) => m.SkillsWays)) : null;
export const BackdropTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/experience/Backdrop").then((m) => m.Backdrop)) : null;
export const ExperienceTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/experience/ExperienceBoard").then((m) => m.ExperienceBoard)) : null;
export const RolePageTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/experience/RoleBackdrop").then((m) => m.RoleBackdrop)) : null;
