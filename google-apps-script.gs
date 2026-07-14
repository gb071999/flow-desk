const SPREADSHEET_ID = "";
const ADMIN_SECRET = "";

const SHEETS = {
  categories: "Categories",
  projects: "Projects",
  tasks: "Tasks",
  deletedProjects: "DeletedProjects",
  deletedTasks: "DeletedTasks",
  meta: "Meta"
};

const HEADERS = {
  Categories: ["id", "name", "sortOrder", "viewerVisible"],
  Projects: ["id", "name", "color", "categoryId", "sortOrder"],
  Tasks: ["id", "projectId", "title", "notes", "status", "priority", "due", "owner", "progress", "created", "sortOrder"],
  DeletedProjects: ["trashId", "deletedAt", "projectJson", "tasksJson"],
  DeletedTasks: ["trashId", "deletedAt", "taskJson"],
  Meta: ["key", "value"]
};

const DEFAULT_CATEGORIES = [
  { id: "cat-work", name: "工作", sortOrder: 0, viewerVisible: true },
  { id: "cat-life", name: "生活", sortOrder: 1, viewerVisible: false }
];

function doGet(e) {
  try {
    ensureSheets_();
    let state = readState_();
    const params = e && e.parameter ? e.parameter : {};
    if (params.mode === "viewer") {
      state = filterViewerState_(state, params.tab || "");
    }
    return json_({ ok: true, state, updatedAt: new Date().toISOString() });
  } catch (error) {
    return json_({ ok: false, error: String(error) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || "{}");
    if (ADMIN_SECRET && body.secret !== ADMIN_SECRET) {
      return json_({ ok: false, error: "invalid secret" });
    }
    if (body.action !== "save" || !body.state) {
      return json_({ ok: false, error: "missing state" });
    }
    ensureSheets_();
    writeState_(body.state);
    return json_({ ok: true, updatedAt: new Date().toISOString() });
  } catch (error) {
    return json_({ ok: false, error: String(error) });
  }
}

function getBook_() {
  if (SPREADSHEET_ID) return SpreadsheetApp.openById(SPREADSHEET_ID);
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheets_() {
  const book = getBook_();
  Object.values(SHEETS).forEach((name) => {
    let sheet = book.getSheetByName(name);
    if (!sheet) sheet = book.insertSheet(name);
    migrateHeaders_(sheet, HEADERS[name]);
  });

  if (readRows_(SHEETS.categories).length === 0) {
    writeRows_(SHEETS.categories, DEFAULT_CATEGORIES.map((category) => [
      category.id, category.name, category.sortOrder, category.viewerVisible
    ]));
  }
}

function migrateHeaders_(sheet, headers) {
  const currentLastColumn = Math.max(sheet.getLastColumn(), headers.length);
  const current = sheet.getLastRow()
    ? sheet.getRange(1, 1, 1, currentLastColumn).getValues()[0].map(String)
    : [];
  const hasSameHeaders = headers.every((header, index) => current[index] === header) && current.length === headers.length;
  if (hasSameHeaders) {
    sheet.setFrozenRows(1);
    return;
  }

  const existingRows = sheet.getLastRow() > 1
    ? sheet.getRange(2, 1, sheet.getLastRow() - 1, currentLastColumn).getValues()
    : [];
  const migrated = existingRows.map((row, rowIndex) => headers.map((header) => {
    const oldIndex = current.indexOf(header);
    if (oldIndex >= 0) return row[oldIndex];
    if (header === "categoryId") return DEFAULT_CATEGORIES[0].id;
    if (header === "sortOrder") return rowIndex;
    if (header === "viewerVisible") return false;
    return "";
  }));

  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  if (migrated.length) sheet.getRange(2, 1, migrated.length, headers.length).setValues(migrated);
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, headers.length);
}

function readState_() {
  const meta = Object.fromEntries(readRows_(SHEETS.meta).map((row) => [row.key, row.value]));
  const categories = normalizeCategories_(readRows_(SHEETS.categories));
  const firstCategoryId = categories[0] ? categories[0].id : DEFAULT_CATEGORIES[0].id;
  const projects = readRows_(SHEETS.projects).map((project, index) => ({
    ...project,
    categoryId: project.categoryId || firstCategoryId,
    sortOrder: Number(project.sortOrder || index)
  }));
  const tasks = readRows_(SHEETS.tasks).map((task, index) => ({
    ...task,
    progress: Number(task.progress || 0),
    created: Number(task.created || Date.now()),
    sortOrder: Number(task.sortOrder || index)
  }));

  return {
    selectedCategory: meta.selectedCategory || "all",
    selectedProject: meta.selectedProject || "all",
    expandedProjects: parseJson_(meta.expandedProjects, []),
    completedExpanded: meta.completedExpanded === "true",
    trashExpanded: meta.trashExpanded === "true",
    categories,
    projects,
    tasks,
    deletedProjects: readRows_(SHEETS.deletedProjects).map((row) => ({
      id: row.trashId,
      deletedAt: Number(row.deletedAt || Date.now()),
      project: parseJson_(row.projectJson, {}),
      tasks: parseJson_(row.tasksJson, [])
    })),
    deletedTasks: readRows_(SHEETS.deletedTasks).map((row) => ({
      id: row.trashId,
      deletedAt: Number(row.deletedAt || Date.now()),
      task: parseJson_(row.taskJson, {})
    }))
  };
}

function writeState_(state) {
  const categories = normalizeCategories_(state.categories || DEFAULT_CATEGORIES);

  writeRows_(SHEETS.categories, categories.map((category) => [
    category.id, category.name, category.sortOrder || 0, Boolean(category.viewerVisible)
  ]));

  writeRows_(SHEETS.projects, (state.projects || []).map((project, index) => [
    project.id, project.name, project.color, project.categoryId || categories[0].id, Number(project.sortOrder || index)
  ]));

  writeRows_(SHEETS.tasks, (state.tasks || []).map((task, index) => [
    task.id, task.projectId, task.title, task.notes, task.status, task.priority,
    task.due, task.owner, task.progress || 0, task.created || Date.now(), Number(task.sortOrder || index)
  ]));

  writeRows_(SHEETS.deletedProjects, (state.deletedProjects || []).map((item) => [
    item.id, item.deletedAt || Date.now(), JSON.stringify(item.project || {}), JSON.stringify(item.tasks || [])
  ]));

  writeRows_(SHEETS.deletedTasks, (state.deletedTasks || []).map((item) => [
    item.id, item.deletedAt || Date.now(), JSON.stringify(item.task || {})
  ]));

  writeRows_(SHEETS.meta, [
    ["selectedCategory", state.selectedCategory || "all"],
    ["selectedProject", state.selectedProject || "all"],
    ["expandedProjects", JSON.stringify(state.expandedProjects || [])],
    ["completedExpanded", String(Boolean(state.completedExpanded))],
    ["trashExpanded", String(Boolean(state.trashExpanded))],
    ["savedAt", new Date().toISOString()]
  ]);
}

function filterViewerState_(state, requestedTab) {
  const requested = requestedTab
    ? state.categories.filter((category) => category.id === requestedTab && category.viewerVisible)
    : [];
  const visible = requested.length ? requested : state.categories.filter((category) => category.viewerVisible).slice(0, 1);
  const categories = visible.length ? visible : state.categories.slice(0, 1);
  const categoryIds = new Set(categories.map((category) => category.id));
  const projects = state.projects.filter((project) => categoryIds.has(project.categoryId));
  const projectIds = new Set(projects.map((project) => project.id));
  return {
    ...state,
    selectedCategory: categories[0] ? categories[0].id : "all",
    selectedProject: "all",
    categories,
    projects,
    tasks: state.tasks.filter((task) => projectIds.has(task.projectId)),
    deletedProjects: [],
    deletedTasks: []
  };
}

function normalizeCategories_(categories) {
  const source = categories && categories.length ? categories : DEFAULT_CATEGORIES;
  return source.map((category, index) => ({
    id: category.id || `cat-${index + 1}`,
    name: category.name || `分頁 ${index + 1}`,
    sortOrder: Number(category.sortOrder || index),
    viewerVisible: category.viewerVisible === true || category.viewerVisible === "TRUE" || category.viewerVisible === "true"
  }));
}

function readRows_(sheetName) {
  const sheet = getBook_().getSheetByName(sheetName);
  const values = sheet.getDataRange().getValues();
  if (values.length <= 1) return [];
  const headers = values[0];
  return values.slice(1).filter((row) => row.some((cell) => cell !== "")).map((row) => {
    const item = {};
    headers.forEach((header, index) => item[header] = row[index]);
    return item;
  });
}

function writeRows_(sheetName, rows) {
  const sheet = getBook_().getSheetByName(sheetName);
  const headers = HEADERS[sheetName];
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  if (rows.length) sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  sheet.autoResizeColumns(1, headers.length);
}

function parseJson_(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    return fallback;
  }
}

function json_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
