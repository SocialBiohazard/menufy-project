import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import test from "node:test";
import {
  parseMenuFile,
  parsePortion,
  parsePrice,
} from "../lib/menu-import";
import { templateCsv } from "../lib/menu-import-template";

test("parses Turkish and international price formats", () => {
  assert.equal(parsePrice("250"), 250);
  assert.equal(parsePrice("₺250,00"), 250);
  assert.equal(parsePrice("1.250"), 1250);
  assert.equal(parsePrice("1.250,50 TL"), 1251);
  assert.equal(parsePrice("1,250.00"), 1250);
  assert.equal(parsePrice("abc"), null);
  assert.equal(parsePrice(""), null);
});

test("parses portions", () => {
  assert.deepEqual(parsePortion("250 g"), { amount: 250, unit: "G" });
  assert.deepEqual(parsePortion("33cl"), { amount: 330, unit: "ML" });
  assert.deepEqual(parsePortion("1,5 L"), { amount: 1.5, unit: "L" });
  assert.equal(parsePortion(""), null);
  assert.equal(parsePortion("big"), "invalid");
});

test("the downloadable template imports cleanly", () => {
  const menu = parseMenuFile("template.csv", Buffer.from(templateCsv(), "utf8"));
  assert.deepEqual(menu.issues, []);
  assert.equal(menu.itemCount, 4);
  assert.deepEqual(menu.categories.map((c) => c.name), ["Kahvaltı", "Ana Yemekler", "İçecekler"]);
  assert.equal(menu.categories[0].names.en, "Breakfast");
  const kebab = menu.categories[1].items[0];
  assert.equal(kebab.names.en, "Adana Kebab");
  assert.equal(kebab.isNew, true);
  assert.equal(kebab.portionUnit, "G");
  assert.deepEqual(menu.languages, ["en"]);
});

test("accepts English headers, commas, quotes and section rows", () => {
  const csv = [
    "Category,Name,Name_EN,Description,Price,Tags",
    "Soups,,,,,",
    ',Lentil Soup,,"Red lentils, lemon",120,',
    ',"Tripe ""Işkembe""",,,150,sold out',
    "Desserts,Baklava,Baklava,,\"1.200\",featured",
    "Desserts,Mystery,,,ask,",
  ].join("\n");
  const menu = parseMenuFile("menu.csv", Buffer.from(csv));
  assert.equal(menu.itemCount, 3);
  assert.equal(menu.categories[0].name, "Soups");
  assert.equal(menu.categories[0].items[0].description, "Red lentils, lemon");
  assert.equal(menu.categories[0].items[1].name, 'Tripe "Işkembe"');
  assert.equal(menu.categories[0].items[1].isAvailable, false);
  assert.equal(menu.categories[1].items[0].price, 1200);
  assert.equal(menu.categories[1].items[0].isFeatured, true);
  assert.equal(menu.issues.length, 1);
  assert.equal(menu.issues[0].row, 6);
});

test("reports a missing header row", () => {
  const menu = parseMenuFile("x.csv", Buffer.from("a;b;c\n1;2;3"));
  assert.equal(menu.itemCount, 0);
  assert.equal(menu.issues.length, 1);
});

function zip(files: Record<string, string>) {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(content, "utf8"));
    const nameBytes = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt16LE(nameBytes.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBytes, data);
    centrals.push(central, nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

test("reads the first worksheet of an .xlsx workbook", () => {
  const workbook = zip({
    "xl/workbook.xml": '<workbook><sheets><sheet name="Menü" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
    "xl/sharedStrings.xml": "<sst><si><t>Kategori</t></si><si><t>Ürün</t></si><si><t>Fiyat</t></si><si><t>Tatlılar</t></si><si><r><t>Fıstıklı </t></r><r><t>Baklava</t></r></si></sst>",
    "xl/worksheets/sheet1.xml":
      '<worksheet><sheetData>' +
      '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c></row>' +
      '<row r="2"><c r="A2" t="s"><v>3</v></c><c r="B2" t="s"><v>4</v></c><c r="C2"><v>320</v></c></row>' +
      '<row r="3"><c r="B3" t="inlineStr"><is><t>Künefe &amp; Dondurma</t></is></c><c r="C3"><v>275.5</v></c></row>' +
      "</sheetData></worksheet>",
  });
  const menu = parseMenuFile("menu.xlsx", workbook);
  assert.deepEqual(menu.issues, []);
  assert.equal(menu.categories[0].name, "Tatlılar");
  assert.deepEqual(
    menu.categories[0].items.map((item) => [item.name, item.price]),
    [["Fıstıklı Baklava", 320], ["Künefe & Dondurma", 276]],
  );
});
