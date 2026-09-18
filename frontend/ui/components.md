# Component Library

Version: 1.0

---

# Purpose

This document defines every reusable UI component used throughout the application.

Every screen must be built using these components.

Do not create new button styles, card styles, inputs, or layouts unless they are first added to this document.

---

# Component Categories

## Navigation

- Sidebar
- Top Navigation Bar
- Breadcrumb
- Tabs
- Pagination

---

## Buttons

### Primary Button

Purpose

Main call-to-action.

Examples

- Save
- Create
- Add New
- Continue

---

### Secondary Button

Purpose

Secondary actions.

Examples

- Cancel
- Back
- Edit

---

### Ghost Button

Purpose

Low emphasis actions.

Examples

- View
- Learn More
- Show Details

---

### Danger Button

Purpose

Destructive actions.

Examples

- Delete
- Remove
- Reset

---

### Icon Button

Purpose

Actions represented only by an icon.

Examples

- Search
- Notifications
- Settings
- More Options

---

# Inputs

The application may only use the following input components.

- Text Input
- Search Input
- Email Input
- Password Input
- Number Input
- Date Picker
- Select Dropdown
- Multi Select
- Text Area
- Checkbox
- Radio Button
- Toggle Switch

---

# Cards

Only these card types are allowed.

## Summary Card

Displays key metrics.

Examples

- Revenue
- Balance
- Users
- Expenses

---

## Information Card

Displays structured information.

---

## Chart Card

Contains graphs and charts.

---

## Table Card

Contains data tables.

---

## Empty State Card

Shown when no data exists.

---

## Statistic Card

Displays one highlighted statistic.

---

# Tables

Only one table style should exist.

Features

- Search
- Sort
- Filter
- Pagination
- Row Actions
- Empty State
- Loading State

---

# Lists

Available list components.

- Standard List
- Activity List
- Timeline
- Notification List

---

# Navigation

Navigation components.

Sidebar

Contains

- Logo
- Main Navigation
- Workspace
- Footer

Top Navigation

Contains

- Search
- Quick Actions
- Notifications
- User Profile

Breadcrumb

Used for navigation hierarchy.

Tabs

Used to switch content inside a page.

Pagination

Used in long lists.

---

# Profile Components

Available profile components.

Avatar

User image.

Avatar Group

Multiple users.

Online Status

Active indicator.

Profile Dropdown

Account actions.

---

# Feedback Components

Toast

Short confirmation message.

Alert

Important information.

Badge

Small status label.

Tooltip

Extra information.

Progress Indicator

Shows completion.

Skeleton Loader

Loading placeholder.

---

# Overlay Components

Modal

Centered dialog.

Drawer

Slides from screen edge.

Dropdown Menu

Action menu.

Popover

Small contextual panel.

---

# Charts

Available chart types.

- Line Chart
- Bar Chart
- Area Chart
- Pie Chart
- Donut Chart

No additional chart styles should be introduced.

---

# Empty States

Every page should provide an empty state.

Contains

- Illustration or Icon
- Title
- Description
- Primary Action

---

# Loading States

Every major component should support loading.

Available loading patterns.

- Skeleton
- Spinner
- Progress Bar

---

# Component Rules

- Reuse components whenever possible.
- Do not create duplicate components with different appearances.
- Components should remain visually identical across the application.
- Variants may change behavior, not overall design language.
- Every new page must be assembled from these components instead of inventing new ones.