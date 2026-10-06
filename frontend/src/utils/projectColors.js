// Purpose: the only project colors the form and the sidebar are allowed to use.
// Data source: the `color` string saved on the project document.
// Downstream: ProjectModal swatches, and the sidebar folder, hover, and active background.
export const PROJECT_COLORS = [
    { id: 'slate',  label: 'Slate',  swatch: 'bg-slate-400', icon: 'text-slate-400', hover: 'hover:bg-slate-100', active: 'bg-slate-100' },
    { id: 'red',    label: 'Red',    swatch: 'bg-red-500',   icon: 'text-red-500',   hover: 'hover:bg-red-50',    active: 'bg-red-50' },
    { id: 'orange', label: 'Orange', swatch: 'bg-orange-500', icon: 'text-orange-500', hover: 'hover:bg-orange-50', active: 'bg-orange-50' },
    { id: 'amber',  label: 'Amber',  swatch: 'bg-amber-500', icon: 'text-amber-500', hover: 'hover:bg-amber-50',  active: 'bg-amber-50' },
    { id: 'green',  label: 'Green',  swatch: 'bg-green-500', icon: 'text-green-500', hover: 'hover:bg-green-50',  active: 'bg-green-50' },
    { id: 'blue',   label: 'Blue',   swatch: 'bg-blue-500',  icon: 'text-blue-500',  hover: 'hover:bg-blue-50',   active: 'bg-blue-50' },
    { id: 'purple', label: 'Purple', swatch: 'bg-purple-500', icon: 'text-purple-500', hover: 'hover:bg-purple-50', active: 'bg-purple-50' },
    { id: 'pink',   label: 'Pink',   swatch: 'bg-pink-500',  icon: 'text-pink-500',  hover: 'hover:bg-pink-50',   active: 'bg-pink-50' },
];

// Purpose: turn a saved color id into the classes for one sidebar row.
// Data source: project.color. An unknown or missing id uses slate.
// Downstream: the folder color, the hover wash, and the active row background.
export const colorTheme = (colorId) => {
    return PROJECT_COLORS.find((color) => color.id === colorId) || PROJECT_COLORS[0];
};
