class TextEditor {
    constructor() {
        this.editor = document.getElementById('editor');
        this.wordCountDisplay = document.getElementById('word-count');
        this.charCountDisplay = document.getElementById('char-count');
        this.saveStatus = document.getElementById('save-status');

        this.init();
    }

    init() {
        // Load saved content
        const savedContent = localStorage.getItem('text-editor-content');
        if (savedContent) {
            this.editor.innerHTML = savedContent;
            this.updateStats();
        }

        // Event listeners
        this.editor.addEventListener('input', () => {
            this.updateStats();
            this.autoSave();
        });

        // Keyboard shortcuts
        this.editor.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key.toLowerCase()) {
                    case 'b':
                        e.preventDefault();
                        this.format('bold');
                        break;
                    case 'i':
                        e.preventDefault();
                        this.format('italic');
                        break;
                    case 'u':
                        e.preventDefault();
                        this.format('underline');
                        break;
                    case 'f':
                        e.preventDefault();
                        this.toggleFindReplace();
                        break;
                    case 'p':
                        e.preventDefault();
                        this.exportPDF();
                        break;
                    case 'z':
                        // Default browser undo is usually fine, but we can handle it if needed
                        break;
                }
            }
        });

        // Find and Replace elements
        this.findReplaceBar = document.getElementById('find-replace-bar');
        this.findInput = document.getElementById('find-input');
        this.replaceInput = document.getElementById('replace-input');
    }

    format(command, value = null) {
        // For basic formatting, we use a more modern approach
        const selection = window.getSelection();
        if (!selection.rangeCount) return;

        const range = selection.getRangeAt(0);

        // Map commands to tags
        const commandMap = {
            'bold': 'B',
            'italic': 'I',
            'underline': 'U',
            'strikethrough': 'STRIKE'
        };

        if (commandMap[command]) {
            this.toggleStyle(commandMap[command]);
        } else {
            // Fallback for more complex commands that are harder to replicate manually
            // like lists or alignment, though they are also deprecated.
            // In a real production app, we'd use a library or a much more complex DOM parser.
            document.execCommand(command, false, value);
        }

        this.editor.focus();
        this.updateStats();
        this.autoSave();
    }

    applyStyle(styleName, value) {
        const selection = window.getSelection();
        if (!selection.rangeCount || selection.isCollapsed) return;

        const range = selection.getRangeAt(0);
        const span = document.createElement('span');
        span.style[styleName] = value;

        try {
            span.appendChild(range.extractContents());
            range.insertNode(span);
            selection.selectAllChildren(span);
        } catch (e) {
            console.error("Failed to apply style:", e);
        }

        this.editor.focus();
        this.updateStats();
        this.autoSave();
    }

    toggleStyle(tagName) {
        const selection = window.getSelection();
        if (!selection.rangeCount || selection.isCollapsed) return;

        const range = selection.getRangeAt(0);
        const container = range.commonAncestorContainer;
        const parentElement = container.nodeType === 1 ? container : container.parentElement;

        // Check if we are already inside the tag
        const existingTag = parentElement.closest(tagName);

        if (existingTag && this.editor.contains(existingTag)) {
            // Remove the tag (unwrap)
            const fragment = document.createDocumentFragment();
            while (existingTag.firstChild) {
                fragment.appendChild(existingTag.firstChild);
            }
            existingTag.parentNode.replaceChild(fragment, existingTag);
        } else {
            // Apply the tag (wrap)
            const newElement = document.createElement(tagName);
            try {
                newElement.appendChild(range.extractContents());
                range.insertNode(newElement);
                selection.selectAllChildren(newElement);
            } catch (e) {
                console.error("Failed to wrap selection:", e);
            }
        }
    }

    insertImage() {
        const url = prompt("Entrez l'URL de l'image :");
        if (url) {
            const img = document.createElement('img');
            img.src = url;
            this.insertNodeAtCursor(img);
        }
    }

    insertLink() {
        const url = prompt("Entrez l'URL du lien :");
        if (url) {
            const selection = window.getSelection();
            if (!selection.rangeCount || selection.isCollapsed) {
                const a = document.createElement('a');
                a.href = url;
                a.textContent = url;
                a.target = "_blank";
                this.insertNodeAtCursor(a);
            } else {
                const range = selection.getRangeAt(0);
                const a = document.createElement('a');
                a.href = url;
                a.target = "_blank";
                a.appendChild(range.extractContents());
                range.insertNode(a);
            }
        }
    }

    insertTable() {
        const rows = prompt("Nombre de lignes :", "3");
        const cols = prompt("Nombre de colonnes :", "3");

        if (rows && cols) {
            const table = document.createElement('table');
            for (let i = 0; i < rows; i++) {
                const tr = document.createElement('tr');
                for (let j = 0; j < cols; j++) {
                    const td = document.createElement('td');
                    td.innerHTML = "&nbsp;";
                    tr.appendChild(td);
                }
                table.appendChild(tr);
            }
            this.insertNodeAtCursor(table);
        }
    }

    insertNodeAtCursor(node) {
        const selection = window.getSelection();
        if (!selection.rangeCount) return;

        const range = selection.getRangeAt(0);
        range.deleteContents();
        range.insertNode(node);

        // Move cursor after the inserted node
        range.setStartAfter(node);
        range.setEndAfter(node);
        selection.removeAllRanges();
        selection.addRange(range);

        this.updateStats();
        this.autoSave();
    }

    toggleFindReplace() {
        this.findReplaceBar.classList.toggle('hidden');
        if (!this.findReplaceBar.classList.contains('hidden')) {
            this.findInput.focus();
        }
    }

    findAndReplace() {
        const findText = this.findInput.value;
        const replaceText = this.replaceInput.value;

        if (!findText) return;

        const content = this.editor.innerHTML;
        const newContent = content.split(findText).join(replaceText);
        this.editor.innerHTML = newContent;

        this.updateStats();
        this.autoSave();
    }

    exportPDF() {
        window.print();
    }

    updateStats() {
        const text = this.editor.innerText.trim();
        const words = text ? text.split(/\s+/).length : 0;
        const chars = text.length;

        this.wordCountDisplay.textContent = `${words} mot${words > 1 ? 's' : ''}`;
        this.charCountDisplay.textContent = `${chars} caractère${chars > 1 ? 's' : ''}`;
    }

    autoSave() {
        this.saveStatus.textContent = 'Enregistrement...';
        this.saveStatus.classList.add('saving');

        localStorage.setItem('text-editor-content', this.editor.innerHTML);

        setTimeout(() => {
            this.saveStatus.textContent = 'Enregistré';
            this.saveStatus.classList.remove('saving');
        }, 1000);
    }
}