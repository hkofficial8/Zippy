### [2026-09-19 01:57] - [Kanban Drag-and-Drop Plan]
- **What**: Planned @dnd-kit/react integration so tickets can be dragged between Todo / In Progress / Done without changing backend routes.
- **Why**: Status today is click-only (dropdown). Drag-and-drop is the expected Kanban interaction and should reuse the existing optimistic PUT /tasks/:id status update.
- **Key Concepts/APIs Used**:
  - Provider pattern (`DragDropProvider`)
  - Multiple sortable lists (`useSortable` + `group`)
  - Droppable empty columns (`useDroppable` + `CollisionPriority.Low`)
  - Optimistic UI with snapshot rollback on `event.canceled`
  - Drag handle (`handleRef`) so nested buttons still receive clicks
- **Interview Prep**:
  1. *Why not wrap the whole app in DragDropProvider?* -> Hint: Keep the drag tree as small as the board so login/modals/layout never participate in collision detection.
  2. *Why persist status but not index?* -> Hint: Filters make visible indexes a subset; saving them would corrupt order. Ranking needs a dedicated `position` field later.
 

 
### [2026-09-19 17:20] - [Kanban Drag-and-Drop (status only)]
- **What**: Tickets can be dragged between Todo / In Progress / Done. Dropping on a column updates `status` through the existing optimistic PUT. A DragOverlay follows the pointer. No intra-column reorder and no `position` field.
- **Why**: Status was click-only (dropdown). Drag-and-drop is the expected Kanban interaction and had to reuse `handleStatusChange` so the dropdown, search, and filters keep working.
- **Key Concepts/APIs Used**:
  - Provider pattern (`DragDropProvider` scoped to the column row)
  - `useDraggable` on cards (`type: 'item'`) and `useDroppable` on columns (`id` = status)
  - `onDragEnd` persist path (status only; same-column drops are a no-op)
  - `DragOverlay` ghost card
  - `PointerSensor` + `PointerActivationConstraints.Distance` (mouse) / `Delay` (touch)
- **Interview Prep**:
  1. *Why PointerSensor instead of MouseSensor?* -> Hint: @dnd-kit/react v0.5 merged mouse/touch/pen into PointerSensor. Branch on `event.pointerType` for mouse vs touch.
  2. *Why not update state in onDragOver?* -> Hint: Without sorting, live list mutation is unnecessary. Overlay + column highlight is enough; persist once on drop so filters/delete do not fight the drag.

### [2026-09-19 23:58] - [Loading States, Toasts, Abort, Retry, Undo-Delete]
- **What**: Split page/data loading (column skeleton on GET) from action loading (Creating... on POST). Success/error toasts on create. Failed GETs show a Retry panel. Project switch aborts the previous GET. Delete hides the card immediately, then waits 4s for Undo before calling `DELETE /api/tasks/:id`. If that DELETE fails, the card is restored and an error toast is shown.
- **Why**: The board unmounted into "Loading board data..." on refetch, failed fetches were console-only, create used `alert()`, and delete had no backend route and no rollback. Switching projects could also apply a stale GET to the wrong board.
- **Key Concepts/APIs Used**:
  - Page loading vs action loading (skeleton vs pending button)
  - AbortController + `fetch` `signal` (ignore `AbortError`)
  - Error as UI state (`loadError` + Retry), not only a toast
  - Delayed destructive API + `pendingDeletesRef` Map (Undo cancels the timeout so DELETE never fires)
  - Snapshot rollback on failed status PUT
  - Append-on-create instead of `refreshTrigger` refetch
  - `react-hot-toast` at app root; call-site notifications (not inside `fetchWithAuth`)
- **How AbortController works here**: Each Board/Dashboard GET creates `new AbortController()`, passes `{ signal }` into `fetchWithAuth`, and `abort()`s in the effect cleanup. Switching Project A → B cancels A's request. Without this, A can finish *after* B and overwrite B's tasks. Aborts are not toasted and do not set `loadError` — they are not user-facing failures. This is a correctness fix for the loading effect (stale-response race), not a new product feature.
- **How failed-load retry works here**: A GET failure sets `loadError` and shows a Retry button in the main pane (not the sidebar). Toasts disappear; Retry is the next action. Interview angle: loading, success, and failure are three UI states.
- **How undo-delete works here**: ⋯ → Delete removes the card immediately, stores the full task in a Map, shows an Undo toast, and starts a 4s timeout. Undo: `clearTimeout`, drop the Map entry, put the card back — **no API**. Timeout / project switch / unmount: `DELETE` fires. If the server/network fails at that moment, restore the card (if still on the same project) and `notify.error('Could not delete ticket.')`. Undo does not need a recreate endpoint because DELETE has not run yet. Confirm dialogs are worse: extra click on the happy path, no grace period after a mistake.
- **Interview Prep**:
  1. *Why not toast inside `fetchWithAuth`?* -> Hint: The helper cannot know if a call is a silent status move or a user-facing create. Call-site toasts keep that policy explicit. AbortError would also become a fake error toast.
  2. *Why abort on project switch instead of ignoring the old response in a `let cancelled` flag?* -> Hint: A cancelled flag prevents `setState`, but the HTTP request still occupies the network and can 401/redirect. `AbortController` cancels the request itself. A cancelled flag is a fine fallback if the API cannot take a `signal`.
  3. *Why delay DELETE instead of deleting immediately and POSTing the task back on Undo?* -> Hint: Recreate would mint a new `_id`, break any in-flight PUT, and need extra payload. Delayed DELETE makes Undo a local rollback. The cost: flush pending deletes on unmount/project switch so the next GET does not resurrect the card.
  4. *What if DELETE fails after the 4s grace period?* -> Hint: The card already looked gone. Catch the failed `DELETE`, toast the error, and insert the stored task back if the user is still on that project. If they switched projects, skip restore — a later GET of the original project will show the task because it was never deleted.

### [2026-09-20 01:46] - [Board Task Leak on Project Change + Append-on-Create]
- **What**: New projects no longer show tickets from the previous project. Creating a ticket appends it to the current board immediately (no full-page reload).
- **Why**: `tasks` stayed in Board state until the next GET finished, and `pendingCreatedRef` could merge the last created ticket into a different project's empty GET. Create also lived only in an effect, so the new card often never painted until refresh.
- **Key Concepts/APIs Used**:
  - Remount-on-key (`key={activeProjectId}`) to reset Board state per project
  - Scope displayed tasks by `task.project`
  - Same-project guard before merging `pendingCreatedRef` into GET results
  - Append-on-create in both render (`tasksWithCreated`) and `setTasks`
- **Interview Prep**:
  1. *Why key the Board by project id?* -> Hint: Switching projects is a new data context. Remounting drops the old `tasks` array and refs so Project B cannot paint Project A's cards while GET B is in flight.
  2. *Why filter tasks by project even after remount?* -> Hint: Defense in depth. If an in-flight GET or leftover `createdTask` still holds the old id, the filter hides it instead of waiting for a refresh.
     
     ## 1. created task not showing wihout reloading the page 2. when we create new project its show last task in prev porject

     ?before reload createed task show at top after reload it show at bottoms -- why its that

### [2026-09-20] - Small frontend UI fixes

    add new icon was placed before project collapse |
    seach bar size and glow fix
    proejcts in sidbar font ui change 



- **What**: Sidebar Projects header (toggle + always-visible +), Inter font, quiet active-project pill, tighter search, title/icon alignment.
- **Why**: The list header, selected project, and search still read like default browser chrome instead of the saved UI rules.
- **Key Concepts/APIs Used**:
  - Compound header (collapse vs create)
  - Selected state as surface, not link color
  - Design tokens vs Tailwind defaults
- **Interview Prep**:
  1. *Why not hide the + when the list collapses?* -> Hint: Collapse is for scan density; create is a persistent action and should stay in the section chrome.
  2. *Why a background pill instead of purple text?* -> Hint: Color-only selection fails contrast and looks like a hyperlink; a fill is the scan target.








