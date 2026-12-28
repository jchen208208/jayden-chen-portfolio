"use client";

import dynamic from "next/dynamic";

/**
 * What's on trial in the sections, each with its own buttons along the bottom to
 * switch between the candidates. Only in development: a build leaves all of it
 * out (each is asked for in a branch that's dropped, so none of it's ever
 * bundled), and these are null.
 */

export const AboutTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./next/AboutTrial").then((m) => m.AboutTrial)) : null;
export const ProjectsTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/projects/ProjectsWays").then((m) => m.ProjectsWays)) : null;
export const ProjectPageTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/projects/NextWindow").then((m) => m.NextWindow)) : null;
export const SkillsTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/skills/SkillsWays").then((m) => m.SkillsWays)) : null;
export const SkylineTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/experience/SkylineWays").then((m) => m.SkylineWays)) : null;
export const ExperienceTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/experience/ExperienceBoard").then((m) => m.ExperienceBoard)) : null;
export const RolePageTrial = process.env.NODE_ENV === "development" ? dynamic(() => import("./ways/experience/DotsToNext").then((m) => m.DotsToNext)) : null;
