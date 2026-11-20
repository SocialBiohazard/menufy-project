"use client";

import { useState } from "react";
import { Coffee, CookingPot, Soup, Waves } from "lucide-react";
import { CardHoverEffect } from "@/components/ui/card-hover-effect";
import type { AgencyCopy } from "@/lib/agency-copy";
import { formatPrice, type Lang } from "@/lib/i18n";

const categories = [
  { id: "starter", icon: Soup, dishes: [
    { name: "artichoke", detail: "artichokeText", price: 240 },
    { name: "aubergine", detail: "aubergineText", price: 195 },
  ] },
  { id: "mains", icon: CookingPot, dishes: [
    { name: "bass", detail: "bassText", price: 560 },
    { name: "risotto", detail: "risottoText", price: 410 },
  ] },
  { id: "drinks", icon: Coffee, dishes: [
    { name: "lemonade", detail: "lemonadeText", price: 130 },
    { name: "coffee", detail: "coffeeText", price: 95 },
  ] },
] as const;

export function MenuDemo({ copy, lang }: { copy: AgencyCopy; lang: Lang }) {
  const [selected, setSelected] = useState<string>(categories[0].id);
  const category = categories.find((entry) => entry.id === selected) ?? categories[0];
  return (
    <div className="agency-demo" aria-label={copy.example}>
      <div className="agency-demo-brand">
        <Waves aria-hidden="true" />
        <p>{copy.demoName}</p>
        <span>{copy.example}</span>
      </div>
      <CardHoverEffect className="agency-demo-categories" items={[...categories]} onSelect={setSelected}
        selectedId={selected} renderCard={({ id, icon: Icon }) => <span><Icon aria-hidden="true" />{copy[id]}</span>} />
      <ul className="agency-demo-dishes" aria-live="polite">
        {category.dishes.map((dish) => (
          <li key={dish.name}>
            <div><strong>{copy[dish.name]}</strong><p>{copy[dish.detail]}</p></div>
            <span><bdi>{formatPrice(dish.price, "TRY", lang)}</bdi></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
