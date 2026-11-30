# AKB VFX Portfolio

This is a static HTML/CSS/JS portfolio for Aashish Kumar Bankala.

The repository's Netlify configuration serves this `redesign_01` directory as the website. The current published project content comes from `assets/js/published-state.js`, generated from the local editor export. Future browser edits must be exported and incorporated into that source file before they appear on the live site.

## Edit Your Projects

Open `projects.html` and choose **Edit projects**. Click the heading or a card to edit it with a live preview. Ctrl-click cards to add or remove them from the selection. Shift-click a second card to select it and every card between it and the first. Size, radius, and color controls apply to all selected cards. Drag a card to a different grid slot to reorder it; the other cards move aside, and the new order is kept when you save. Choose **Add project** to create another card, then **Save changes**. Open a card's detail page and use **Edit project** to click and edit its visible text, including metadata labels, navigation text, and gallery captions. Undo and redo remain available after saving.

The editing toolbar appears only when this site is opened as a local file or from localhost. Hosted visitors see no edit buttons, and editor scripts do not start on hosted domains.

Before publishing changes made in the browser editor, reload the local Projects page, open **Edit projects**, and click **Export site data**. The downloaded JSON includes custom projects, project details, card order, heading settings, and saved colors. Browser storage does not become part of the published site until that data is incorporated into the source files.

In the Projects editor, click the Work label or its green bar, either heading word, a card title, category, date, software, badge group, or card content to edit that element's size and X/Y position. Drag selected elements to move them with snapping. Use Width and Height for their dimensions. Click a card background to adjust card width, height, and position; drag the background to reorder cards, or Alt-drag it to offset its position within the grid. Reset selected element restores its default size and position.

The Work text and its vertical green bar are separate selections. Every color picker in the Projects and project detail editors shows the same saved color library. Changing a color keeps the old swatch and places the new one immediately after it. Click a swatch to use it, or right-click it to remove it from the library. The palette is stored in this browser.

On a project detail page, empty metadata values show a clickable placeholder while **Edit project** is open. Use **Add text box** to create movable text, **Duplicate selected text** to copy its appearance, or Ctrl+C then Ctrl+V to copy and paste a selected text box. The inspector edits its text, size, color, and position. Select an added box and use **Remove text box** or Delete to remove it. Save changes to keep the boxes.

To crop a project card cover, double-click the card while the Projects editor is open, or select it and click **Crop cover**. Drag the cover to move it, drag the lower-right handle or use the Zoom slider to resize it, then save. This works for both image and video covers and also updates the card on the home page. **Reset crop** restores the original framing.

While crop mode is open, the full image or video extends beyond the card at low opacity. The card boundary shows the saved crop.

Dragging does not change zoom. When the source has no extra image beyond a card edge at 100%, increase Zoom or drag the corner handle before moving in that direction.

Hold **Compare previous crop** to overlay the earlier framing at half opacity. Release the button to return to the current crop. The prior saved crop remains available after saving and reopening the editor.

For media imports, run `start-editor.cmd` and open the local editor address it launches. In **Edit projects** or **Edit project**, drop a video or image into the editor, choose a file, or paste a full Windows file path. The local editor copies it into `assets/media/projects/`, shows the full destination path, and places the relative site path in the selected media field. Click **Save changes** to keep the project edit. The local service runs only on `127.0.0.1:4173`.

New projects start with a placeholder cover. To use media already in the site, enter a relative `assets/media/` or `assets/images/` path. For example:

```js
{
  type: "image",
  src: "assets/images/my-breakdown.jpg",
  caption: "Before and after comp breakdown."
}
```

Imported media files are copied into this folder on disk. Project text, layout, and media references are stored in the current browser; export a backup before moving to another browser or device.

## Replace The Logo

When you have your logo PNG, add it to `assets/images/` and replace the temporary `AKB` mark in each HTML file with an image.

## Resume

The resume link points to:

`assets/docs/AashishKumarBankala_Resume_2026.pdf`

Replace that file when you update your resume.

## Edit Artwork

Open `assets/js/artwork.js` to replace the placeholder collage items with images or videos.

For example:

```js
{
  title: "Creature sketch",
  type: "image",
  src: "assets/images/artwork/creature-sketch.jpg",
  ratio: "4 / 5"
}
```
