package dev.paperstage.actor.behavior;

/**
 * Một sự thật của bối cảnh, khai báo trong data/behavior/vocabulary.json.
 * locks: những phần cơ thể bị chiếm khi sự thật này đúng; index: vị trí bit của nó.
 */
public record Situation(int index, String id, String name, int locks) { }
