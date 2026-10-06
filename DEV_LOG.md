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


  ### 2026-09-23 - Project URL routes and dashboard shell
- **What**: Added `/project/:projectId` so the board loads tasks for that project only. After login, `/` redirects to `/dashboard`, which shows “This is the dashboard” inside the existing sidebar. Clicking a project opens its board. Creating a project does the same.
- **Why**: Screens were swapped in React state, so the address bar never changed and there was no way to open one project’s tasks. The dashboard placeholder had no sidebar, so there was nothing to click.
- **Key Concepts/APIs Used**: [React Router `BrowserRouter`, `Routes`, `Route`, `Navigate`, `useParams`, `useNavigate`, URL as the source of the active project id]
- **⚡ Hard Errors & Traps**:
 - **Issue/Error**: `BrowserRouter is not defined`, `Route is not defined`, `Project is not defined`, `activeProjectId is not defined`
 - **Root Cause**: The router components were rendered without imports, and `Project.jsx` still read `activeProjectId` after that state was deleted.
 - **Fix Applied**: Import `BrowserRouter`, `Route`, and `Project`. Read `projectId` from `useParams()` and navigate on sidebar clicks instead of `setActiveProjectId`.
 - **Seen before?**: Related to [2026-09-20 01:46] Board Task Leak on Project Change, but that one was leftover board state. This one is a variable that no longer exists.
 - *Interview Prep Prompt*: Practice the symptom → investigation → root cause → fix narrative out loud.
 - **Issue/Error**: `No routes matched location "/"`
 - **Root Cause**: Login left the URL at `/`, and the only logged-in route was `/project/:projectId`.
 - **Fix Applied**: Match `/` with `<Navigate to="/dashboard" replace />` and render a dashboard route.
 - **Seen before?**: No.
- **Interview Prep**:
 1. *Where does the board get the project id?* → Hint: `useParams()` on `/project/:projectId`, then `GET /tasks/${projectId}`. The sidebar list is only for names.
 2. *Why did login warn “No routes matched location /”?* → Hint: Setting `user` re-renders `<Routes>`, but the path was still `/` and nothing was registered for it.
 3. *Why keep the project id in the URL instead of `useState`?* → Hint: Refresh and a pasted link reopen the same board. State defaults back to whichever project the effect picks.








/error
1. Problem / symptoms
The app crashed on load, and the console named missing values: BrowserRouter, Route, Project, and activeProjectId. After those were defined, a logged-in visit still logged No routes matched location "/". The screen for / was blank because no route claimed that path.

2. Root cause and how it was diagnosed
main.jsx rendered <BrowserRouter> with no import. App.jsx rendered <Route> and <Project> but only imported Routes. A second return for Login sat under the first return, so it never ran. Project.jsx imported useParams and never called it, then still used activeProjectId after that useState was removed. The browser points at the line that reads the missing name. The / warning is the same incomplete table: login does not change the path, and /project/:projectId does not match /.

3. Applied fix and why it works
Import the router pieces that the JSX uses. In Project, const { projectId } = useParams() is the id. Sidebar and “create project” call navigate(/project/${id}). The board already requests GET /tasks/${activeProject._id}, and activeProject is the list item whose _id equals that param. For /, a logged-in <Navigate to="/dashboard" replace /> runs before the warning, and /dashboard renders the placeholder inside Layout so the sidebar is on screen.

4. Alternatives considered and why they were rejected
Keeping activeProjectId in state and ignoring the URL still leaves refresh and shared links on the wrong board. Putting the whole board back on /dashboard removes the separate project URL you asked for. A catch-all route that renders nothing would silence the warning and still leave / blank.

5. Lesson learned
Deleting a state variable means every remaining read of that name has to move to the new source, here the URL param. A <Routes> block only covers paths you listed. Login does not change the path by itself.

6. Repeat check
Not the same root cause as [2026-09-20 01:46] Board Task Leak on Project Change. That bug was old tasks still sitting in board state. This one was a deleted variable plus a path with no route.

### [2026-09-28] - [Members, assignee, and assigned-tasks dashboard]
- **What**: A project has an owner and optional members. Only the owner adds or removes people. Any member can create, edit, drag, and delete tasks. Assignee is who the work is for, not a permission. The dashboard lists tasks assigned to the logged-in user and links to the board to edit them. Cards show the person's name from the API.
- **Why**: `Project.members` and `Task.assignee` already existed, but create always stored only the owner, task routes only checked "is logged in", and `updateTask` wrote the whole request body. The dashboard was the placeholder "This is the dashboard". The card never rendered a name.
- **Design we kept** (the pitch, then what we built):
  1. A project can be created by one person. The owner is always in `members` and cannot be removed. Extra people are optional. We did not require a second member, because existing projects are only `[owner]` and a solo account could not create a project otherwise.
  2. Only the owner changes the roster. The check is `project.owner` equals `req.user._id`.
  3. The picker is every registered user (`User.find` of `name` and `email`), not "who is logged in right now". There is no session list to query.
  4. Any project member can edit any task on that board. Assignee does not lock the card. An unassigned card would otherwise be uneditable, and drag-and-drop would fail for everyone except one person.
  5. The dashboard is view-only on purpose. It does not mount drag, edit, or delete. Clicking a card goes to `/project/:projectId`, which is the existing board URL.
- **Key Concepts/APIs Used**:
  - ObjectId ref + `.populate('assignee', 'name email')` and `.populate('members', 'name email')`
  - One helper, `loadProjectForMember`, used by create, list, update, and delete
  - Update whitelist (`title`, `description`, `status`, `priority`, `dueDate`, `assignee`). `project` is never copied, so a drag that sends `{ status }` still works
  - `assignee` of `''` or missing becomes `null`. A non-member id is 400
  - `GET /api/users` behind `protect`, password excluded with `.select('name email')`
  - `PUT /api/projects/:id/members` replaces the list, forces the owner to stay, then `Task.updateMany` sets `assignee: null` for anyone removed
  - `GET /api/tasks/assigned/me` registered **above** `GET /:projectId`
  - Shared card markup (`TaskCardBody`) so the dashboard never calls `useDraggable`
- **Change flow**:
  1. Create project: `ProjectModal` loads `GET /api/users`, sends optional `memberIds`. `resolveMemberIds` drops duplicates, rejects unknown ids, and always includes the owner. Response populates `owner` and `members`.
  2. Later, only the owner opens Members on the board. `PUT /api/projects/:id/members` saves the new list and unassigns removed people. `Project.jsx` replaces that project in state. `Board` clears those assignees on the open cards without another task GET.
  3. The task modal's Assignee select is the unique owner + members. Create and edit send `assignee: id || null`. Edit prefills `editingTask.assignee._id` because GET returns a populated object, not a raw id.
  4. The card renders `task.assignee.name`, or `Unassigned`.
  5. Dashboard calls `GET /api/tasks/assigned/me` (assignee = logged-in user, project name populated) and renders `TaskCardBody` as a link. The sidebar Dashboard button navigates to `/dashboard`.
- **Files**:
  - `backend/utils/projectAccess.js` — membership check, assignee check, member-id list
  - `backend/controllers/Taskcontroller.js` — 403 unless owner or member; whitelist; `getMyAssignedTasks`
  - `backend/controllers/projectcontroller.js` — members on create, owner-only update, unassign on remove
  - `backend/controllers/usercontroller.js`, `backend/routes/userRoutes.js`, `backend/server.js` — `GET /api/users`
  - `backend/routes/projectsRoutes.js` — `PUT /:id/members`
  - `backend/routes/taskRoutes.js` — `GET /assigned/me` before `/:projectId`
  - `frontend/src/components/modals/MemberPicker.jsx`, `MembersModal.jsx`, `ProjectModal.jsx`
  - `frontend/src/pages/Project.jsx`, `frontend/src/components/Kanban/Board.jsx` — owner-only Members button
  - `frontend/src/components/modals/Taskmodal.jsx`, `frontend/src/components/Kanban/TaskCard.jsx`
  - `frontend/src/pages/Dashboard.jsx`, `frontend/src/components/layout/Sidebar.jsx`
- **⚡ Hard Errors & Traps**:
  - **Issue/Error**: `GET /api/tasks/assigned/me` would be read as a project id
  - **Root Cause**: `GET /:projectId` was already registered, so Express treats the next path segment as `:projectId` unless the fixed path is registered first.
  - **Fix Applied**: Register `GET /assigned/me` above `GET /:projectId`.
  - **Seen before?**: No.
  - *Interview Prep Prompt*: Practice the symptom → investigation → root cause → fix narrative out loud.
  - **Issue/Error**: Saving an assignee of `''` fails the ObjectId cast
  - **Root Cause**: The form used an empty string for Unassigned. Mongoose only accepts a user id or `null`.
  - **Fix Applied**: The modal sends `null`. `normalizeAssignee` turns `''`, missing, and `null` into `null`, and rejects an id that is not the owner or a member.
  - **Seen before?**: No.
- **Interview Prep**:
  1. *What is the difference between a member and an assignee?* → Hint: Membership is who may touch the project. Assignee is who the task is for. The dashboard is only "assigned to me". The board is where any member edits.
  2. *Why check membership on the server if the button is already hidden?* → Hint: Hiding Members or Edit is not a lock. Anyone with a token and a task id could PUT before `loadProjectForMember`.
  3. *Why unassign tasks in the same request that removes a member?* → Hint: Otherwise they disappear from the roster but still see those cards on the dashboard, and they can no longer open the board.
  4. *Why not render `TaskCard` on the dashboard?* → Hint: `useDraggable` has to run inside `DragDropProvider`, and the card also renders Edit, Delete, and the status dropdown. Hooks cannot be skipped with an `if`, so the visual body is the shared piece.

### [2026-09-28] - [Columns scroll inside the screen]
- **What**: A long column no longer stretches the page. The board fills the space under the top bar, and extra cards scroll inside that column. The scrollbar track is hidden. Wheel, trackpad, and touch still scroll. A shorter screen shows about 4 cards; a taller one shows more than 5.
- **Why**: The column grew with every card, so Done ran off the bottom of the window. The scrollbar that appeared was the thick gray Windows bar beside the cards.
- **Key Concepts/APIs Used**:
  - Height chain: `h-dvh` on the shell, `min-h-0` + `overflow-hidden` on `main`, `flex-1 min-h-0` on the column row, `overflow-y-auto` on the card list
  - `scrollbar-width: none` and `::-webkit-scrollbar { display: none }` (class `scroll-hidden`)
- **Files**:
  - `frontend/src/components/layout/Layout.jsx`
  - `frontend/src/components/Kanban/Board.jsx`
  - `frontend/src/components/Kanban/Column.jsx`
  - `frontend/src/components/Kanban/BoardSkeleton.jsx`
  - `frontend/src/pages/Dashboard.jsx` (the assigned list scrolls on its own, because `main` no longer scrolls the page)
  - `frontend/src/index.css`
- **⚡ Hard Errors & Traps**:
  - **Issue/Error**: After the class change, the Done column was still ~1400px tall and the DOM still had `space-y-2 mb-2 min-h-16`
  - **Root Cause**: Imports used `components/kanban/...` while the folder on disk is `Kanban`. On Windows those are the same file, but Vite cached them as two module URLs. The lowercase URL kept serving the old transform, so the browser never ran the new column code.
  - **Fix Applied**: Point `Project.jsx` and `Dashboard.jsx` at `components/Kanban/...`, which is the path git already stores.
  - **Seen before?**: Not the same as [2026-09-23] missing router imports. That was a name that was never imported. This was two casings of one path, and only one of them updated.
  - *Interview Prep Prompt*: Practice the symptom → investigation → root cause → fix narrative out loud.
- **Interview Prep**:
  1. *Why `min-h-0` on a flex child?* → Hint: Flex items default to `min-height: auto`, so they refuse to shrink below their content and the column grows the page again. `min-h-0` lets `overflow-y-auto` actually scroll.
  2. *Why hide the scrollbar instead of restyling it?* → Hint: The bar was taking a strip of the column and looked like a separate control. Hiding the chrome keeps the scroll behavior. `scrollbar-width: none` covers Firefox; `::-webkit-scrollbar` covers Chrome and Edge.

### [2026-09-28] - [Edit an existing project]
- **What**: The owner can edit a project after it exists. The same create dialog opens as "Edit Project", prefilled with the title, description, and current members. Saving updates all three. The owner checkbox stays locked. Removing a person still unassigns their tasks on that project. Sidebar follow-up: the unused three-dot icon next to each project is gone, and the selected project's background covers the full row. Login and register now use the same light TaskBoard theme as the board.
- **Why**: `ProjectModal` only POSTed a new project. Adding people later was a separate Members button, and there was no way to change the project title or description. The board looked like it had no edit-project action.
- **what code changes in what file we did**:
  - `backend/controllers/projectcontroller.js` — `updateProject` on `PUT /api/projects/:id`. Owner only. Writes `name`, `description`, and `memberIds`. Shared `applyMemberList` with the older members route so a removed person is unassigned in the same save.
  - `backend/routes/projectsRoutes.js` — `PUT /:id` next to `PUT /:id/members`.
  - `frontend/src/components/modals/ProjectModal.jsx` — `editingProject` switches the form from create to edit. Edit sends the PUT. Create is unchanged.
  - `frontend/src/pages/Project.jsx` — stores `editingProject`, replaces that project in state from the response.
  - `frontend/src/components/Kanban/Board.jsx` — the owner button is now **Edit** and opens that dialog.
  - Removed `frontend/src/components/modals/MembersModal.jsx`. Member changes live in the edit form, so there are not two dialogs for the same list.
  - `frontend/src/components/layout/Sidebar.jsx` — removed the three-dot button beside each project. It did not open a menu (`onDelete` / `onEdit` were ignored by React). The selected row now uses `w-full`, so the highlight covers the whole row instead of shrinking to the project name.
  - `frontend/src/pages/Login.jsx`, `frontend/src/pages/Register.jsx`, `frontend/src/App.jsx` — auth screens were still the dark slate page with blue buttons. They now use the light `#F8F9FA` page, a white card, slate text, and the purple TaskBoard button. The shell uses `my-auto` inside `min-h-dvh` so a short window scrolls instead of clipping the form.
- **Key Concepts/APIs Used**:
  - One modal, two modes (same pattern as the task modal's `editingTask`)
  - Owner check on the server, not only a hidden button
  - `Task.updateMany` when a member is removed
- **Interview Prep**:
  1. *Why not a second modal just for edit?* → Hint: The fields are the same as create. A prop decides POST vs PUT, the way `editingTask` already does for tickets.
  2. *Why can only the owner rename the project?* → Hint: Members can already edit tasks. Changing the workspace name and who is on it is the owner's job, same rule as the member list.
  3. *What happens to a task when its person is unchecked?* → Hint: `applyMemberList` saves the new members, then sets `assignee` to null on that project's tasks for anyone who left. They drop off the dashboard because the dashboard is "assigned to me".

### [2026-10-01] - /error - Other tab showed the wrong user
1. **Problem / Symptoms**: Logging in as a second user in the same Chrome made the first tab show that person's projects. Incognito stayed correct. A reload of the first tab then hid the projects that user was never added to.
2. **Root Cause**: `token` and `jira_user` live in `localStorage`, so every tab of one Chrome profile shares one login. `AuthContext` read `jira_user` only at startup. The other tab kept the first user's project list and task list in React state. The next API call already sent the new token, so the screen and the request were two different people.
3. **Applied Fix**: `AuthContext` listens for the browser `storage` event on `token` and `jira_user`. The other tab reloads once. It reads `jira_user` again and fetches projects for whoever is logged in now. The tab you clicked Login or Logout in does not reload, because `storage` does not fire there.
4. **Alternatives considered**: `sessionStorage` would let two tabs be two users, and a normal second tab would start logged out. Updating React state without a reload can miss a list that lives outside that update. A socket or React Query does the same job with more machinery.
5. **Lesson learned**: One Chrome profile is one account. Incognito, or another Chrome profile, is how you look at two users at once. After you switch accounts, the other tab must not keep the previous person's screen.
6. **Repeat check**: Same family as [2026-09-20] Board Task Leak on Project Change: old client data painted for a new context. That one was an in-flight task GET after a project switch. This one is the shared login, not a task request.
   - *Interview Prep Prompt*: Practice the symptom → investigation → root cause → fix narrative out loud.

### [2026-10-06] - [Filter tasks by query params]
- **What**: `GET /api/tasks/:projectId` takes optional `status`, `priority`, and `assignee`. The board filters by priority and assignee, with a My Tasks toggle and a Clear filters button. There is no status dropdown. The three columns stay on screen.
- **Why**: The board was filtering priority in the browser after downloading every task. Query params let MongoDB return only the matching tasks, and every combination is one request. This is filtering (exact field match), not text search.
- **what code changes in what file we did**:
  - `backend/controllers/Taskcontroller.js` — `getProjectTasks` checks the project id (`400` if it is not a valid ObjectId), keeps `loadProjectForMember`, then builds `{ project, status?, priority?, assignee? }` and runs `Task.find(filter)`. A field is copied only when that query param was sent, and only when it is a plain string. `status` must be `todo`, `in-progress`, or `done`. `priority` must be `low`, `medium`, or `high`. `assignee` must pass `mongoose.isValidObjectId`.
  - `frontend/src/components/Kanban/Board.jsx` — filter state is `{ priority: '', assignee: '' }`. Empty means All and is left off the query string. My Tasks sets `assignee` to `user._id` from auth. The Assignee dropdown writes the same field, so the purple highlight is `filters.assignee === user._id`. Clear filters sets both back to `''`. Assignee names come from `activeProject.members[].user` (`name` and `email` are already populated by `GET /projects`). The schema stores `{ user: ObjectId, role }`, not the name.
- **Key Concepts/APIs Used**: [query-param filtering, conditional Mongo filter (AND), `mongoose.isValidObjectId`, Express query parser, `AbortController`, auth context]
- **Scope decisions**:
  - `projectId` stays in the path. That is what the membership check already uses. A non-member still gets 403. A well-formed id for a missing project still gets 404.
  - No status dropdown on the board. The columns are already Todo, In Progress, and Done. The API still accepts `status` for a later list view.
  - No search param. The topbar text search still filters the list the server already returned.
  - No `/tasks/my`, no per-filter routes, no pagination. `page` and `limit` would be `.skip()` and `.limit()` on this same query later.
  - `GET /tasks/assigned/me` stays. That list is your tasks across every project, for the dashboard. My Tasks on the board is only the open project.
  - Switching projects remounts the board (`key={projectId}`), so the filters reset. A filter change aborts the previous GET and keeps the current cards up until the new response arrives. A project switch still clears the list first.
  - A status change (drag or the status control) updates that card locally. Status is not a filter, so the card stays on the board and moves column.
  - If a member is removed while you are filtering by them, the assignee filter is cleared. Otherwise the dropdown would say All Assignees while the request still sent their id.
- **Interview Prep**:
  1. *Why build the filter field by field instead of passing `req.query` to `Task.find`?* → Hint: `req.query` is untrusted. With Express's `extended` parser (the Express 4 default), `?status[$ne]=todo` arrives as `{ status: { $ne: 'todo' } }`, and `Task.find` would run that `$ne`. This app is Express 5, whose default parser is `simple`, so that URL shows up as the key `status[$ne]` and `req.query.status` is undefined. The `typeof === 'string'` check is what keeps an object or array out of `find` if the parser is later set back to `extended`. Enum values and `mongoose.isValidObjectId` are the second gate, for strings that are the wrong shape.
  2. *Why not `GET /tasks/my`, or one route per filter?* → Hint: Every combination is an equality match on fields the Task schema already has. One `find` with the fields that were sent covers a single filter and every combination, and the membership check runs once. A second route would repeat that check and the same query. `GET /tasks/assigned/me` stays, because the dashboard lists your tasks across every project. My Tasks on the board is `assignee=<current user id>` for the open project only.
  3. *Why is a filter object an AND? Where would `page` and `limit` go?* → Hint: `{ project, priority: 'high', assignee }` means the task's project, priority, and assignee must all match. An OR would be a `$or` array. `page` and `limit` are not filters. They would be `.skip()` and `.limit()` on the same query after the filter object is built. They are not implemented.
  4. *Why is there no status dropdown?* → Hint: The columns are already Todo, In Progress, and Done. A status param would empty the other two columns and fight drag-and-drop. The API still accepts `status` (`todo`, `in-progress`, `done`) so a list view can use it later. Priority is `low`, `medium`, `high`. The assignee field on Task is `assignee`.
  5. *What happens if the user changes filters twice quickly?* → Hint: The load effect depends on `filters.priority` and `filters.assignee`. Each run creates an `AbortController` and the cleanup aborts the previous GET. The aborted response is ignored. Only the latest response is written into `tasks`.

### [2026-10-06] - [Socket.IO live task updates]
- **What**: Creating, updating, or deleting a task updates every other board open on that same project. The socket does not write to MongoDB.
- **Why**: The board only changed in the browser that made the REST call. Everyone else had to refresh.
- **what code changes in what file we did**:
  - `backend/server.js` — Express is wrapped in `http.createServer`. Socket.IO listens on that server. CORS origin is `CLIENT_URL`. The handshake checks the JWT from `socket.handshake.auth.token`. `project:join` calls `loadProjectForMember` and then `socket.join('project:<projectId>')`. `project:leave` calls `socket.leave`. `app.set('io', io)` so controllers can emit.
  - `backend/controllers/Taskcontroller.js` — after a successful create, update, or delete, `emitToProjectRoom` sends `task:created`, `task:updated`, or `task:deleted` (`{ id }`) to that project's room.
  - `frontend/src/hooks/useProjectSocket.js` — one connection per open board, token in the handshake, join on connect, refetch on connect/reconnect, leave and disconnect on cleanup.
  - `frontend/src/components/Kanban/Board.jsx` — the three events patch `tasks`. Create skips an id that is already in the list. Update replaces that card with the server copy.
  - `backend/.env` and `backend/.env.example` — `CLIENT_URL` is the Vite origin (`http://localhost:5173`). Packages: `socket.io` on the backend, `socket.io-client` on the frontend.
- **Key Concepts/APIs Used**: [Socket.IO rooms, JWT handshake middleware, emit-after-write, client dedupe by task id, refetch on reconnect]
- **Interview Prep**:
  1. *Why emit from the controller instead of from the browser that dragged the card?* → Answer: The database write is the source of truth. `createTask`, `updateTask`, and `deleteTask` emit only after MongoDB succeeds, so a failed PUT never moves the other board. The browser that dragged still uses `fetchWithAuth`. The socket only tells the room. If the client emitted on drag, the other boards could show a status the server rejected.
  2. *Why a room per project instead of emitting to every connected socket?* → Answer: Each board emits `project:join` with its project id. The server runs `loadProjectForMember` first, the same check as `GET /api/tasks/:projectId`. Only then does `socket.join('project:<projectId>')`. Controllers emit with `io.to('project:<id>')`, so a socket on another project, or a user who failed the membership check, never hears the event.
  3. *The creator also receives `task:created`. Why is there no second card?* → Answer: The POST response and the socket event both describe the same saved task, and the creator is in the room because their board already joined. `handleRemoteTaskCreated` returns the existing list when `some()` finds that `_id`, so the card from the POST is not inserted again. `task:updated` replaces that one task with the server copy, so the last event wins. A drag does not merge fields with the incoming payload.

### [2026-10-06] - [Password reset checks]
- **What**: Ran the forgot/reset checklist against the live API, the email Resend actually delivered, MongoDB, and the reset page.
- **Why**: Confirm the link is one-time, hashed, expired by the query, and sent from `CLIENT_URL`, and that a missing email gets the same response as a real one.
- **Checks**:
  - Happy path: `n0tofficial052023@gmail.com` was not in the users collection, so it was registered first (Resend only delivers to that address). Forgot-password sent a real email. Opening the link, setting a new password, and signing in landed on the dashboard.
  - One-time use: opening that same link again and submitting a password returned "Reset link is invalid or has expired". The password did not change.
  - Expiry: `RESET_PASSWORD_MS` was set to 1 minute. The stored `resetPasswordExpires` was about 57 seconds ahead. After waiting, the link returned 400. The constant is back to `30 * 60 * 1000`.
  - Unknown email: a forgot request for an address that is not registered returned the same status and the same JSON body as the real address (`200`, "If an account exists for that email, a reset link is on its way.").
  - DB check: the value on the user was the SHA-256 hex of the token in the email link (64 chars). It was not the raw token. After a successful reset those fields were cleared.
  - Old password: login with the password from before the reset returned 401. Login with the new password returned 200.
  - Test route: `GET /api/test-email` returned 404.
  - Hash then query: `resetPassword` runs `hashResetToken` on the URL token, then `findOne({ resetPasswordToken: hashedToken, resetPasswordExpires: { $gt: new Date() } })`. The raw token is not the query value.
  - Bcrypt: the new password uses `bcrypt.genSalt(10)` and `bcrypt.hash`, the same two calls as `registerUser`. The stored value is a cost-10 bcrypt hash, not the plaintext.
  - Link origin: the emailed URL started with `process.env.CLIENT_URL` (`http://localhost:5173/reset-password/...`). Localhost is not hardcoded in the controller.
  - Logs: nothing in the server output contained the raw token or the reset URL. The handler never `console.log`s `rawToken` or `resetUrl`. A Resend failure logs `result.error.message` only.

### [2026-10-06] - Try Demo login
- **What**: Login and signup have a Try Demo button. It signs the visitor into demo@example.com as a member of two seeded projects, and rebuilds those projects on every click. A separate Demo Owner account owns them and cannot sign in.
- **Why**: A visitor can use the board without creating an account, and the next visitor does not see the previous person's edits.
- **what code changes in what file we did**
  - `backend/models/User.js` — `isDemo` boolean, default false
  - `backend/utils/resetDemoData.js` — find-or-create both accounts, delete projects they own, recreate two projects and their tasks, one reset at a time
  - `backend/controllers/authcontroller.js` — demo login JWT; block login, password change, and password reset for `isDemo`; reject the two emails on register
  - `backend/routes/authroute.js` — `POST /api/auth/demo` with the existing in-memory rate limiter (10 per 15 minutes per IP)
  - `frontend/src/services/authservice.js`, `frontend/src/context/AuthContext.jsx` — call the route and store `isDemo` with the session
  - `frontend/src/pages/Login.jsx`, `frontend/src/pages/Register.jsx` — Try Demo button and failure toast
  - `frontend/src/components/layout/Layout.jsx` — demo banner
  - `frontend/src/components/layout/Topbar.jsx` — hide Change password when `isDemo` is true
- **Key Concepts/APIs Used**: [JWT issued the same way as login, role stored on `project.members[].role`, idempotent seed, in-memory rate limit, shared mutable demo account]
- **Interview Prep**:
  1. *Where is Owner vs Member stored?* → Hint: On each project’s `members` array, not on the User. `requireRole('owner')` blocks rename and delete. Task routes only check that the caller is a member.
  2. *Why is the demo owner a different user?* → Hint: The visitor must be a member so the existing owner checks hide Edit and return 403 on project delete. The owner account has a random password and `isDemo`, so normal login rejects it.
  3. *Why reset on every click instead of a fresh database per visitor?* → Hint: One shared account and one seed function. A per-visitor copy would be a second tenancy model. The cost is that two people in the demo at once share the same rows, and the next click replaces them.

### [2026-10-07] - [Sidebar, one Create task, project color]
- **What**: The project list stays open under a small PROJECTS label. Each project has a folder in one of eight colors. New cards are created from one button on the board, always as Todo. The dashboard can filter assigned tasks by priority.
- **Why**: The list collapse, three column plus buttons, and a dead three-dot menu were extra controls. A new card always starts in Todo and is moved after that. Color is how you tell projects apart in the sidebar.
- **what code changes in what file we did**
  - `frontend/src/components/layout/Sidebar.jsx` — no collapse arrow; PROJECTS is a section label; nested rows; folder uses `project.color`; hover and the open row use a light tint of that color. No left border.
  - `frontend/src/components/Kanban/Column.jsx` — removed the per-column plus and the three-dot button that had no click handler.
  - `frontend/src/components/Kanban/Board.jsx` — one solid Create task button on the right of the header. It calls `onOpenTaskModal('todo')`. The title is `text-2xl` and the folder is `1em` of that title.
  - `frontend/src/pages/Dashboard.jsx` — priority dropdown filters the assigned list already in state.
  - `frontend/src/components/modals/ProjectModal.jsx` — eight color swatches on create and on edit.
  - `frontend/src/utils/projectColors.js` — the only color ids and their Tailwind classes.
  - `backend/models/Project.js` — `color` enum, default `slate`.
  - `backend/controllers/projectcontroller.js` — create and update accept only those eight ids. A missing color is saved as slate.
- **Key Concepts/APIs Used**: [enum on the schema, controlled swatch group, client-side filter on an already loaded list, one create path with a fixed default status]
- **⚡ Hard Errors & Traps**:
  - **Issue/Error**: `text-decoration: underline` on the project title never showed.
  - **Root Cause**: `leading-none` makes the line box as tall as the font, so the underline is clipped.
  - **Fix Applied**: The title no longer uses an underline. The folder size is `1em` of the heading so it stays the same height as the name.
  - **Seen before?**: No earlier DEV_LOG entry. The clip is the line box, not a missing class.
  - *Interview Prep Prompt*: Practice the symptom → investigation → root cause → fix narrative out loud.
- **Interview Prep**:
  1. *Why one Create task button instead of one on each column?* → Hint: Every new card starts as Todo. The other columns are reached by drag or the status control on the card. Three plus buttons implied you could create a card already in Done.
  2. *Why filter dashboard priority in the browser instead of `?priority=` on `GET /tasks/assigned/me`?* → Hint: That screen already loaded the assigned list for search. Priority is another check on the same array. The board filter is different: it refetches `GET /tasks/:projectId` because that list is the whole project.
  3. *Why store `slate` instead of a hex code?* → Hint: The sidebar classes have to be written in source or Tailwind drops them. Eight ids map to those classes. A free hex would need inline styles and would not match the swatches.