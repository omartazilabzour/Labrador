# General rules
- Tell me if an idea seems bad or incoherent with previous choices before making any new changes.
- If anything is not clear or up to interpretation, ask me questions to refine what you're going to do
- For each new version, write an updated README.md file, as well as a commit message that I'll use to keep track of the versioning on my personal github.
- An important thing that I want to ensure is security. I want absolutely no interaction of the .html file with the outside, it should only interact with local files, and not allow anyone in anyway to have access to the information on my computer without my consent. If anything, this is my TOP PRIORITY.

# Ideas for improvements from 0.11.0
- Add a shortcut for openning the literature tab (Ctrl + L)
- The shortcuts button should be moved in the tools button in the left rail. The "Settings" button should be a rail button itself, always at the lowest position among the other rail buttons. The "Change folder" button should be in the "Settings" pop up menu.
- Better "Graph" menu just like in obsidian :
 - It should be possible to filter the nodes that are shown, either by key words, by wether or not they are connected to other nodes ("Orphans"), whether or not they correspond to a file (and not a note), and wether or not they are the last not of the graph branch (they don't point to any other note)
 - It should be possible to create "Groups" through a search bar query. The type of query is indicated first in the form "type:", and the query is after the colon. Query types include "path:" (files/notes in the same directory), "tag:" (notes with the same tag), "line:" (files that contain the query keywords in the same line), "section" where the file contains the queried section. For this part you can largely take inspiration from Obsidian, their thing is very efficient. You can configure the color correponding to each group, and every node corresponding to this group then uses the color. Groups can be added or removed.
 - You sould be able to configure the way nodes and edges are shown through cursor values (for node size, edge thickness etc), and also for the Forces that describe how the nodes interact. Again, for this part, take inspiration from the Graph options in obsidian.
- I want to add a "Tasks" menu to the left rail. I want you to think of a way to efficiently organise my tasks, knowing that:
 - I get new tasks everyday and some are more important/urgent than other. Others are long term
 - Some tasks have sub tasks, and I want to be able to include context to handle them
 - I don't want it to be another set of post it notes that accumulate endlessly and drown the important tasks. I want you to think of a way to be more organised in the most efficient way. Before coding anything for this section, make suggestions, ask me questions, and when I say so you can start implementing your solution.  
# Ideas for improvements from 0.10.0
- In the literature window, change the splitscreen button logo into this one : https://thenounproject.com/icon/split-6450398/ ✅
- When writing Latex :
 - when I input the "$" character, automatically write a second one right next to it to close it. ✅
 - When I'm writing equations, I want the text font to appear different to help me write it more easily, like on obsidian there is a preview when writing equations in latex. ✅
 - Allow to define a set of \newcommand like in latex to have my own commands that I can reuse, with arguments, to write some operators quicker.✅
- Add a small width, unretractible sidebar (to the left of the existing sidebar) that is going to be a general menu sidebar with buttons that can intervene in almost all uses of Labrador. Then displace existing buttons on this sidebar ;✅
  - Literature button : the button is going to be only an open book flaticon, showing "Literature" only when I hover it with my mouse ✅
  - Graph button : same logic, only a graph flaticon ✅
  - "Insert Table" button : with a Table flaticon to insert tables on notes✅
  - "Insert Palette" button : with a painting palette flaticon, to insert a palette on notes ✅
- Itemized lists starting with "-" or "*" don't appear as bulletpoints, make it happen ✅
- Add an outline section in the right side bar when viewing pdfs ✅
# Version 0.9.0
- Split screen notes should have an adjustable width ✅
- in the left sidebar work tree, I should be able to drag and drop folders to change their location in the folder ✅
- Remove the "Create a literature note" in pdf viewings, and allow to input the page that I want to see. ✅
- In the left sidebar, in the end I don't really like that folder titles are in bold, make them normal again.✅
- Show the version number at the bottom of the left sidebar instead of the right sidebar.✅
- I don't really like how the tabs look like. Make it more like the tabs for an internet browser.✅
- The "previous" and "next" arrows are always black. Make them faded when there is no "previous" or "next" note. ✅
- Literature solution :
 - I really like it so far
 - Could you make it so that, on the view of all the resources :
  - There's a button on the right that says : "Split-screen view" when you hover it, with a minimal logo of two tabs opened side by side. When I click on it, it opens the pdf file, and it also opens another chrome window with Labrador on the literature note corresponding to that resource. This is so that I have two windows at the same time that I can manipulate independently and put side by side, to read and take notes if I want to.✅
  - When I click on the resource title, it should only open the pdf, not the pdf and the note.
  - Make the "Literature" interface nicer, in particular in the "status" and 'relevance' fields : I want colored fields (kind of like the blue round boxes you have for the "connections" fields) for the status fields (green for read, orange for reading, purple for to read); and for the relevance, green dots instead of the black ones you have. Also, rename the "Resource" column title into "References".✅

 - When writing latex, if an equation is between "$$" and "$$", it should be the only thing on its line and it should be centered. ✅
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
