# Layout System

# Design Philosophy

Inspired by modern SaaS products such as:

- Linear
- Notion
- Asana
- ClickUp
- SaaSCiro

Principles

✓ Clean
✓ Spacious
✓ Grid Based
✓ Predictable
✓ Consistent
✓ Minimal

---

# Desktop Layout

Viewport

1440px+
Centered Layout

Structure

┌────────────────────────────────────────────────────┐
│ Header                                              │
├───────────────┬─────────────────────────────────────┤
│ Sidebar       │ Main Content                        │
│               │                                     │
│               │                                     │
│               │                                     │
└───────────────┴─────────────────────────────────────┘

---

# Sidebar

Position

Fixed

Width

260px

Height

100vh

Padding

24px

Sections

Logo

Workspace Switcher

Primary Navigation

Divider

Secondary Navigation

Divider

Projects / Groups

Footer

Spacing

24px between sections

Navigation Item Height

44px

Navigation Gap

6px

Navigation Icon

20px

Navigation Text

14px

Active Item

Filled background

Primary accent

Medium font weight

Hover

Subtle surface color

---

# Header

Position

Sticky

Height

72px

Padding

0 32px

Contains

Breadcrumb / Page Title

Search

Quick Actions

Notifications

User Profile

Search Width

320px

Profile Avatar

36px

Gap Between Actions

16px

---

# Main Content

Margin Left

260px

Padding

32px

Maximum Width

1440px

Horizontal Alignment

Centered

Content Gap

32px

---

# Page Sections

Every page should follow this hierarchy.

Page Title

↓

Toolbar / Actions

↓

Summary Section (Optional)

↓

Main Content

↓

Secondary Content (Optional)

↓

Footer Space

---

# Dashboard Layout

Page Title

↓

Quick Actions

↓

Summary Cards

↓

Primary Chart

↓

Secondary Grid

↓

Data Table

↓

Activity Feed (Optional)

Example

┌────────────────────────────────────────────┐
│ Header                                     │
├────────────────────────────────────────────┤
│ Title + Actions                            │
├────────────────────────────────────────────┤
│ Summary Cards                              │
├───────────────────────────┬────────────────┤
│ Main Chart                │ Side Widget    │
├───────────────────────────┴────────────────┤
│ Table / List                              │
└────────────────────────────────────────────┘

---

# CRUD Pages

Used for:

Users

Projects

Invoices

Clients

Products

Structure

Header

↓

Filters

↓

Table

↓

Pagination

---

# Detail Pages

Used for:

User Profile

Project Details

Invoice

Transaction

Structure

Header

↓

Overview Cards

↓

Information Grid

↓

Related Tables

↓

Activity Timeline

---

# Settings Layout

Structure

Header

↓

Tabs

↓

Settings Sections

↓

Save Button

---

# Authentication Pages

Centered Layout

Structure

Logo

↓

Title

↓

Subtitle

↓

Form

↓

Primary Button

↓

Alternative Actions

Maximum Width

420px

---

# Forms

Single Column

Maximum Width

720px

Field Gap

20px

Section Gap

32px

Action Buttons

Bottom Right

---

# Tables

Toolbar

↓

Filters

↓

Table

↓

Pagination

↓

Footer

Toolbar Contains

Search

Filter

Sort

Export

Primary Action

---

# Two Column Layout

Desktop

70% / 30%

Used For

Dashboard

Analytics

Reports

Details

---

# Three Column Layout

Desktop

25%

50%

25%

Used only when necessary.

---

# Cards Grid

Desktop

4 Columns

Gap

24px

Tablet

2 Columns

Mobile

1 Column

---

# Charts

Always inside cards.

Padding

24px

Title

Top Left

Actions

Top Right

Legend

Bottom

---

# Empty State Layout

Centered

Contains

Illustration

Title

Description

Primary Button

Maximum Width

420px

---

# Modal Layout

Header

↓

Body

↓

Footer

Maximum Width

560px

Padding

32px

---

# Responsive

Desktop

Sidebar Fixed

Laptop

Sidebar Collapsible

Tablet

Sidebar Hidden

Drawer Navigation

Mobile

Single Column

Cards Stack

Tables Scroll Horizontally

---

# Alignment Rules

All cards align vertically.

All page titles align with content.

Toolbar always aligns with page title.

Cards should never have random widths.

Charts should always occupy the full available width.

Avoid unnecessary nesting.

---

# White Space Rules

Page Padding

32px

Section Gap

32px

Card Gap

24px

Inside Card Padding

24px

Button Gap

12px

Form Gap

20px

Navigation Gap

6px

Never reduce spacing to fit more content.

Whitespace improves readability.

---

# Layout Rules

Only one sidebar layout.

Only one header layout.

All pages share the same content width.

Cards follow the same grid.

Avoid floating elements.

Avoid overlapping components.

Avoid unnecessary panels.

Favor simplicity over density.

Every page should feel like it belongs to the same product.