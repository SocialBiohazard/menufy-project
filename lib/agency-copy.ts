import tr from "./agency-copy/tr.json";
import en from "./agency-copy/en.json";
import ar from "./agency-copy/ar.json";
import ru from "./agency-copy/ru.json";
import de from "./agency-copy/de.json";
import fr from "./agency-copy/fr.json";
import es from "./agency-copy/es.json";
import it from "./agency-copy/it.json";
import pl from "./agency-copy/pl.json";
import zh from "./agency-copy/zh.json";
import type { Lang } from "./i18n";

export type AgencyCopy = Record<keyof typeof en, string>;
export const agencyCopy = { tr, en, ar, ru, de, fr, es, it, pl, zh } satisfies Record<Lang, AgencyCopy>;
