package dev.paperstage.actor;

import dev.paperstage.storage.HeadLibrary;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

/** Hồ sơ một nhân vật trong data/characters: số đo, quần áo, màu, khuôn mặt, đã trộn với gốc và nắn dáng. source là nguyên văn để gửi cho phần vẽ, heads là kho lưới OBJ mà hồ sơ trỏ tới. */
public record CharacterSheet(String id, String name, JsonView data, String source, HeadLibrary heads) {
    public static CharacterSheet parse(String source, HeadLibrary heads) {
        JsonView json = JsonView.of(Json.parse(source));
        return new CharacterSheet(json.text("id", ""), json.text("name", ""), json, source, heads);
    }
}
