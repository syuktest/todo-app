(() => {
  "use strict";

  const STORAGE_KEY = "todo-app.items.v1";

  /** @typedef {{ id: string, text: string, done: boolean, createdAt: number }} Todo */

  /** @type {Todo[]} */
  let todos = [];
  /** @type {"all" | "active" | "completed"} */
  let filter = "all";
  /** @type {string | null} */
  let editingId = null;

  // --- DOM 참조 ---
  const form = document.getElementById("todo-form");
  const input = document.getElementById("todo-input");
  const list = document.getElementById("todo-list");
  const filtersEl = document.getElementById("filters");
  const emptyState = document.getElementById("empty-state");
  const summary = document.getElementById("summary");
  const activeCount = document.getElementById("active-count");
  const clearBtn = document.getElementById("clear-completed");

  // --- 저장/불러오기 ---
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        todos = parsed.filter(
          (t) => t && typeof t.id === "string" && typeof t.text === "string"
        );
      }
    } catch (err) {
      console.error("할 일을 불러오지 못했습니다:", err);
      todos = [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch (err) {
      console.error("할 일을 저장하지 못했습니다:", err);
    }
  }

  // --- 유틸 ---
  function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function getVisibleTodos() {
    if (filter === "active") return todos.filter((t) => !t.done);
    if (filter === "completed") return todos.filter((t) => t.done);
    return todos;
  }

  // --- 동작 ---
  function addTodo(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    todos.unshift({
      id: makeId(),
      text: trimmed,
      done: false,
      createdAt: Date.now(),
    });
    save();
    render();
  }

  function toggleTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    todo.done = !todo.done;
    save();
    render();
  }

  function deleteTodo(id) {
    todos = todos.filter((t) => t.id !== id);
    if (editingId === id) editingId = null;
    save();
    render();
  }

  function updateTodoText(id, text) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    const trimmed = text.trim();
    if (trimmed) {
      todo.text = trimmed;
    } else {
      // 빈 값으로 수정하면 삭제
      todos = todos.filter((t) => t.id !== id);
    }
    editingId = null;
    save();
    render();
  }

  function clearCompleted() {
    todos = todos.filter((t) => !t.done);
    save();
    render();
  }

  // --- 렌더링 ---
  function render() {
    const visible = getVisibleTodos();

    list.innerHTML = "";
    for (const todo of visible) {
      list.appendChild(renderItem(todo));
    }

    emptyState.hidden = visible.length !== 0;

    const remaining = todos.filter((t) => !t.done).length;
    activeCount.textContent = `${remaining}개 남음`;

    if (todos.length === 0) {
      summary.textContent = "할 일이 없습니다.";
    } else {
      summary.textContent = `전체 ${todos.length}개 · 완료 ${
        todos.length - remaining
      }개`;
    }
  }

  /** @param {Todo} todo */
  function renderItem(todo) {
    const li = document.createElement("li");
    li.className = "todo-item" + (todo.done ? " is-done" : "");
    li.dataset.id = todo.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-item__checkbox";
    checkbox.checked = todo.done;
    checkbox.setAttribute("aria-label", "완료 표시");
    checkbox.addEventListener("change", () => toggleTodo(todo.id));
    li.appendChild(checkbox);

    if (editingId === todo.id) {
      const edit = document.createElement("input");
      edit.type = "text";
      edit.className = "todo-item__edit";
      edit.value = todo.text;
      edit.maxLength = 200;
      edit.addEventListener("keydown", (e) => {
        if (e.key === "Enter") updateTodoText(todo.id, edit.value);
        if (e.key === "Escape") {
          editingId = null;
          render();
        }
      });
      edit.addEventListener("blur", () => updateTodoText(todo.id, edit.value));
      li.appendChild(edit);
      // 편집 입력란에 포커스 (다음 프레임에)
      requestAnimationFrame(() => {
        edit.focus();
        edit.select();
      });
    } else {
      const text = document.createElement("span");
      text.className = "todo-item__text";
      text.textContent = todo.text;
      text.title = "더블클릭하여 수정";
      text.addEventListener("dblclick", () => {
        editingId = todo.id;
        render();
      });
      li.appendChild(text);
    }

    const del = document.createElement("button");
    del.type = "button";
    del.className = "todo-item__delete";
    del.textContent = "×";
    del.setAttribute("aria-label", "삭제");
    del.addEventListener("click", () => deleteTodo(todo.id));
    li.appendChild(del);

    return li;
  }

  // --- 이벤트 바인딩 ---
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    addTodo(input.value);
    input.value = "";
    input.focus();
  });

  filtersEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".filters__btn");
    if (!btn) return;
    filter = btn.dataset.filter;
    for (const b of filtersEl.querySelectorAll(".filters__btn")) {
      b.classList.toggle("is-active", b === btn);
      b.setAttribute("aria-selected", b === btn ? "true" : "false");
    }
    render();
  });

  clearBtn.addEventListener("click", clearCompleted);

  // --- 시작 ---
  load();
  render();
})();
