"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { KITCHEN, photoOf } from "@/lib/site";
import { Writing, wordsIn } from "../../hand/Writing";
import { Pinned, goTo } from "../../scroll/Pinned";
import { Print } from "../Print";
import { recipeBox, shownAt } from "./recipeArt";

const RECIPES = KITCHEN.recipes.map((recipe) => ({ ...recipe, ...photoOf(recipe.photo) }));

export function RecipeBox({ children }: { children?: ReactNode }) {
  const cards = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const begin = useCallback((stage: HTMLElement) => recipeBox({ cards: [...cards.current!.children] as HTMLElement[], tabs: [...tabs.current!.children] as HTMLElement[] })(stage), []);
  return (
    <Pinned screens={3} begin={begin} label="In the kitchen" className="next recipes">
      <div ref={tabs} className="recipe-tabs hand">
        {RECIPES.map(({ slug, label }, n) => (
          <button key={slug} type="button" onClick={(e) => goTo(e.currentTarget, shownAt(n, RECIPES.length))}>
            {label}
          </button>
        ))}
      </div>
      <div ref={cards} className="recipe-cards">
        {RECIPES.map(({ slug, label, image, needs, steps }, n) => (
          <article key={slug} className="recipe hand">
            <h4>
              <Writing words={wordsIn(label).map((word) => ({ ...word, heavy: true }))} seed={n} />
            </h4>
            <div className="recipe-words">
              <p>
                <Writing words={wordsIn(needs)} seed={n + 4} />
              </p>
              <ol>
                {steps.map((step, i) => (
                  <li key={step}>
                    <Writing words={wordsIn(`${i + 1}. ${step}`)} seed={n * 5 + i} />
                  </li>
                ))}
              </ol>
            </div>
            <div className="recipe-photo">
              <Print label={label} image={image} named={false} sizes="32rem" />
              {/* the clip it's held by */}
              <svg viewBox="0 0 9 20" shapeRendering="crispEdges" aria-hidden className="recipe-clip">
                <path d="M2 0h5v1h1v1h1v13h-1V2h-1V1H2v1H1v15h1v1h3v-1h1V5h-1V4H4v1H3v9H2V4h1V3h3v1h1v14h-1v1H1v-1H0V2h1V1h1z" fill="#9c9ca2" />
              </svg>
            </div>
          </article>
        ))}
      </div>
      <h3 className="skills-heading next-title">{KITCHEN.title}</h3>
      {children}
    </Pinned>
  );
}
