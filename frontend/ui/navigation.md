
# Navigation System

Version: 1.0

Purpose

This document defines the navigation system used throughout the application.

Navigation should remain identical across all pages.

Never redesign the sidebar or top navigation for individual screens.

---

# Design Philosophy

Navigation should be

✓ Predictable

✓ Lightweight

✓ Easy to scan

✓ Minimal

✓ Consistent

Navigation is not decorative.

Navigation exists to help users move quickly.

---

# Navigation Structure

Desktop

┌──────────────────────────────────────┐
│ Sidebar                              │
├──────────────────────────────────────┤
│ Logo                                 │
│ Workspace                            │
│                                      │
│ Primary Navigation                   │
│                                      │
│ Divider                              │
│ Secondary Navigation                 │
│                                      │
│ Divider                              │
│ Collections / Projects               │
│                                      │
│ Footer                               │
└──────────────────────────────────────┘

---

# Sidebar

Position

Fixed

Width

260px

Height

100vh

Background

Surface

Border

Right Border Only

Padding

24px

Overflow

Vertical Scroll Only

Sidebar should never scroll horizontally.

---

# Sidebar Sections

Order

1. Logo

2. Workspace Selector

3. Primary Navigation

4. Divider

5. Secondary Navigation

6. Divider

7. Collections / Projects

8. Footer

---

# Logo Area

Height

48px

Contains

Application Logo

Application Name

Optional Workspace Switch

Logo Alignment

Left

Logo Size

32px

Application Name

16px SemiBold

---

# Workspace Switcher

Height

44px

Contains

Workspace Avatar

Workspace Name

Dropdown Icon

Entire row is clickable.

---

# Navigation Items

Height

44px

Horizontal Padding

12px

Gap

12px

Radius

10px

Cursor

Pointer

Alignment

Icon Left

Label Center

Optional Badge Right

---

# Navigation Icons

Size

20px

Stroke

1.75

Icons should come from a single icon library.

Never mix icon styles.

---

# Navigation Labels

Font

14px

Weight

500

Maximum

One Line

Truncate Overflow

---

# Navigation States

Default

Transparent Background

Primary Text

Hover

Surface Hover Background

Active

Primary Light Background (#F4F1FF)

Text Primary (#1A1A1A)

Medium Weight

Brand purple (#6D4CFF) is for CTAs, logo, and focus rings only.

Focused

Focus Ring

Disabled

Reduced Opacity

No Interaction

---

# Navigation Badge

Purpose

Unread counts

Notifications

Pending items

Height

20px

Minimum Width

20px

Horizontal Padding

6px

Radius

999px

---

# Dividers

Thickness

1px

Color

Border

Spacing

20px

---

# Collections

Purpose

Projects

Teams

Workspaces

Folders

Collection Item Height

40px

Nested Items

Indent

16px

Expandable

Yes

Collapsed

Supported

---

# Footer

Position

Bottom

Contains

Settings

Help

Invite

Feedback

Logout

Footer should always remain visible.

---

# Top Navigation

Height

72px

Contains

Breadcrumb

Search

Quick Actions

Notifications

Profile

Padding

32px

---

# Breadcrumb

Purpose

Show current location.

Format

Home

/

Section

/

Page

Maximum

Three Levels

---

# Search

Position

Center

Height

40px

Width

320px

Leading Icon

Search

Placeholder

Search...

Search remains visible on desktop.

---

# Quick Actions

Examples

Create

Add

Import

Export

Notifications

Settings

Gap

12px

---

# Notification Button

Shape

Square

40x40

Contains

Bell Icon

Unread Dot

Optional Badge

---

# Profile Button

Contains

Avatar

User Name (Optional)

Dropdown Arrow

Avatar Size

36px

---

# Profile Menu

Contains

Profile

Preferences

Workspace

Theme

Help

Logout

---

# Mobile Navigation

Sidebar becomes drawer.

Header contains

Menu Button

Page Title

Search

Profile

Bottom Navigation is optional.

---

# Accessibility

Every navigation item

Minimum Height

40px

Keyboard Accessible

Yes

Visible Focus State

Required

Icons require accessible labels.

---

# Navigation Rules

Use one sidebar across the application.

Never change navigation order between pages.

Keep icon sizes consistent.

Only one active item may exist.

Avoid more than two levels of nesting.

Never hide important navigation behind menus.

Use clear labels instead of abbreviations.

Navigation should always feel familiar regardless of which page the user opens.