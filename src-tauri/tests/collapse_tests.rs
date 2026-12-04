use memosmith_lib::notes::{collapse_dir_note, merge_dir_note};

#[test]
fn empty_folder_note_becomes_a_note() {
    let root = std::env::temp_dir().join("memosmith-collapse-empty");
    let _ = std::fs::remove_dir_all(&root);
    let folder = root.join("notes");
    std::fs::create_dir_all(&folder).unwrap();
    std::fs::write(folder.join("notes.dir.md"), "hello").unwrap();

    assert!(collapse_dir_note(folder.to_string_lossy().into()).unwrap());
    assert_eq!(std::fs::read_to_string(root.join("notes.md")).unwrap(), "hello");
    assert!(!folder.exists());
    std::fs::remove_dir_all(&root).unwrap();
}

#[test]
fn folder_with_a_file_stays() {
    let root = std::env::temp_dir().join("memosmith-collapse-full");
    let _ = std::fs::remove_dir_all(&root);
    let folder = root.join("notes");
    std::fs::create_dir_all(&folder).unwrap();
    std::fs::write(folder.join("notes.dir.md"), "hello").unwrap();
    std::fs::write(folder.join("a.md"), "child").unwrap();

    assert!(!collapse_dir_note(folder.to_string_lossy().into()).unwrap());
    assert!(folder.join("notes.dir.md").is_file());
    assert!(!root.join("notes.md").exists());
    std::fs::remove_dir_all(&root).unwrap();
}

#[test]
fn merge_replaces_the_folder_with_one_note() {
    let root = std::env::temp_dir().join("memosmith-merge-notes");
    let _ = std::fs::remove_dir_all(&root);
    let folder = root.join("notes");
    std::fs::create_dir_all(folder.join("sub")).unwrap();
    std::fs::write(folder.join("notes.dir.md"), "page").unwrap();
    std::fs::write(folder.join("a.md"), "child").unwrap();
    std::fs::write(folder.join("sub").join("b.md"), "deep").unwrap();

    merge_dir_note(folder.to_string_lossy().into(), "merged".into()).unwrap();
    assert_eq!(std::fs::read_to_string(root.join("notes.md")).unwrap(), "merged");
    assert!(!folder.exists());
    std::fs::remove_dir_all(&root).unwrap();
}

#[test]
fn merge_keeps_a_folder_that_has_other_files() {
    let root = std::env::temp_dir().join("memosmith-merge-files");
    let _ = std::fs::remove_dir_all(&root);
    let folder = root.join("notes");
    std::fs::create_dir_all(&folder).unwrap();
    std::fs::write(folder.join("a.md"), "child").unwrap();
    std::fs::write(folder.join("pic.png"), "nope").unwrap();

    assert!(merge_dir_note(folder.to_string_lossy().into(), "merged".into()).is_err());
    assert!(folder.join("a.md").is_file());
    assert!(!root.join("notes.md").exists());
    std::fs::remove_dir_all(&root).unwrap();
}
