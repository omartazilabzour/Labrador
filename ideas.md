# Ideas for improving Labrador
- Split screen notes should have an adjustable width
- in the left sidebar worktree, I should be able to drag and drop folders to change their location in the folder
- Remove the "Create a literature note" in pdf viewings, and allow to input the page that I want to see.
- In the left sidebar, in the end I don't really like that folder titles are in bold, make them normal again.
- Show the version number at the bottom of the left sidebar instead of the right sidebar.
# Version 0.8.0 
- Drag and drop notes from a folder to another. Also, be able to drag and drop notes to view multiple notes at the same time. The note should snap into splitting the screen when dragged to the side.
- The "Shortcuts" Button should be on the bottom left side bar between Change folder and Settings
- The right sidebar width should be adjustable like the left one.
- Let me be able to zoom/unzoom on pictures integrated in the notes.

# Version 0.9.0
- This is for thinking for now and not for implementing directly. I want you to think of an optimized system for handling literature. I have a set of .pdf files for every book/article pertinent for my research and I will add a lot more. I want you to organize these literature resources to facilitate a literature review and facilitate adding more resources. I want included in this : 
  * An easy way to store the bibtex file for each resource so I can cite it in my latex report later
  * A way to highlight connections between resources
  * A way to efficiently store and modify notes about each resource

# Version 0.7.0
Implement the following ideas on Labrador code and solve the issues described.
Keep in mind to ask me if something is not clear, and to warn me on possible conflicts between different instructions. Prioritize the items by order in which they appear.

## Logo
Check the logo I sent you, take inspiration on it and make another one from this angle of view of the labrador. 
#347872 : hex code for the color that i want for the logo

## Issues
- When I create a new note, I can't modify it and it doesn't appear on the worktree, fix this
- On the left side bar :
  - Each section 'outline', "backlinks" etc should be collapsible
  - The width of the sidebar should be adjustable by the user : when the mouse is on the border of the sidebar, I should be able to slide it to adjust the width.
  - If the title of the note is so long that it doesn't fit on one line (with respect to the sidebar width) then you should just truncate the title (replace the remaining characters by "..." ) so that it fits on one line only.

## Additional features 
- When a line starts with "-" or "*", it should be viewed as a bullet point. I also want to add bullet point tree architecture with for each tabs
- The title of the note should be on the top of the note, written in the font of a first order title (like when I write "# Title" in the markdown file)
- Add a top bar with the possibility to open multiple tabs at the same time and a "previous" and "next" button that allows to go back to previously viewed notes. The buttons should have respectively a left and right arrow logos
- In the Chrome tab when I open Labrador : show "Labrador" as the tab title, and the tab logo should be the logo for the app that I decided on.
- Add a button to show all the shortcuts added on the app, that is going to be updated as we improve it together. Remind yourself with each version to update it.
- I want to be able to reorganise opened notes in the multiple tabs by dragging and dropping
- I created a repo on my personal github to keep track of the versions of the app. It's under the address https://github.com/omartazilabzour/Labrador/. I want you to interact with this repo when you improve the app. Also create a README.md file that explains the MOST important features as you improve the code. 
- When the .html file is opened, don't open on the graph, open on the last viewed note



## For later 
- Color palette plugin
- For the graph : make it so the nodes don't jiggle. also, allow to customize the view (associate a color by tag, increase the size of the node by how much it is connected to other)
- Add a button "Create a literature note" ?
