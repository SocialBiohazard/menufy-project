import tr from "./operator-settings-copy/tr.json";
import ar from "./operator-settings-copy/ar.json";
import ru from "./operator-settings-copy/ru.json";
import de from "./operator-settings-copy/de.json";
import fr from "./operator-settings-copy/fr.json";
import es from "./operator-settings-copy/es.json";
import it from "./operator-settings-copy/it.json";
import pl from "./operator-settings-copy/pl.json";
import zh from "./operator-settings-copy/zh.json";
import type { Lang } from "./i18n";

export const operatorSettingsCopy: Record<Exclude<Lang, "en">, Record<string, string>> = { tr, ar, ru, de, fr, es, it, pl, zh };
