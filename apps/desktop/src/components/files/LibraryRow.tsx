import { type KeyboardEvent, type MouseEvent, type ReactNode, useState } from "react";
import type { DropZone } from "../../files/rowDrop.js";
import type { LibraryItem } from "../../files/useFileLibrary.js";
import { Button } from "../ui/Button.js";
import { FileIcon, FolderIcon } from "./LibraryIcons.js";
import { RowConfirm } from "./RowConfirm.js";

export interface LibraryRowProps {
  item: LibraryItem;
  name: string;
  details: [type: string, size: string, added: string];
  /** The item being dragged anywhere in the library, if any. */
  dragged: LibraryItem | null;
  /** False while searching: a filtered list has no meaningful order to change. */
  movable: boolean;
  onOpen: () => void;
  onPress: (event: MouseEvent<HTMLTableRowElement>) => void;
  zone?: DropZone | undefined;
  /** Keyboard moves: Alt+↑/↓ reorder, Alt+← moves out to the parent folder. */
  onKeyMove: (direction: "up" | "down" | "out") => void;
  onDelete: () => void;
}

const KEY_MOVES: Record<string, "up" | "down" | "out"> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "out",
};

export function LibraryRow(props: LibraryRowProps) {
  const { item, name, details, dragged, movable } = props;
  const { zone } = props;
  const [confirming, setConfirming] = useState(false);

  const keyMove = (event: KeyboardEvent<HTMLTableRowElement>) => {
    if ((event.key === "Delete" || event.key === "Backspace") && !confirming) {
      event.preventDefault();
      setConfirming(true);
      return;
    }
    const direction = KEY_MOVES[event.key];
    if (!event.altKey || !direction || !movable) return;
    event.preventDefault();
    props.onKeyMove(direction);
  };

  const icon: ReactNode = item.kind === "folder" ? <FolderIcon /> : <FileIcon />;
  return (
    <tr
      data-row={item.kind}
      data-id={item.id}
      data-name={name}
      data-folder={item.kind === "folder" ? item.id : undefined}
      data-movable={movable || undefined}
      data-drop={zone ?? undefined}
      data-dragging={dragged?.id === item.id || undefined}
      className="files-table__row"
      onDoubleClick={props.onOpen}
      onKeyDown={keyMove}
      onMouseDown={movable && !confirming ? props.onPress : undefined}
    >
      <td>
        <span className="files-table__name" data-kind={item.kind}>
          {movable && (
            <svg
              className="files-table__grip"
              aria-hidden="true"
              width="10"
              height="16"
              viewBox="0 0 10 16"
              fill="currentColor"
            >
              {[3, 8, 13].map((y) => (
                <g key={y}>
                  <circle cx="2" cy={y} r="1.4" />
                  <circle cx="8" cy={y} r="1.4" />
                </g>
              ))}
            </svg>
          )}
          {icon}
          <span title={name}>{name}</span>
        </span>
      </td>
      <td>{details[0]}</td>
      <td>{details[1]}</td>
      <td>{details[2]}</td>
      <td>
        {confirming ? (
          <RowConfirm
            what={item.kind === "folder" ? "folder and everything in it" : "file"}
            onCancel={() => setConfirming(false)}
            onDelete={() => {
              setConfirming(false);
              props.onDelete();
            }}
          />
        ) : (
          <span className="files-table__actions">
            <Button
              variant="ghost"
              className="files-table__delete"
              aria-label={`Delete ${name}`}
              onClick={() => setConfirming(true)}
            >
              Delete
            </Button>
            <Button variant="ghost" aria-label={`Open ${name}`} onClick={props.onOpen}>
              {item.kind === "folder" ? "→" : "↗"}
            </Button>
          </span>
        )}
      </td>
    </tr>
  );
}
