package com.skillswap.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/skills")
public class SkillsController {

    private static final List<String> TRENDING = Arrays.asList(
            "Web Development",
            "UI/UX Design",
            "Data Analysis",
            "Spoken English",
            "Digital Marketing",
            "Python Basics",
            "React Basics",
            "SQL Fundamentals"
    );

    @GetMapping("/suggestions")
    public List<String> suggestions(@RequestParam(value = "q", required = false) String q) {
        if (q == null || q.isBlank()) {
            return TRENDING;
        }
        String s = q.toLowerCase(Locale.ROOT);
        if (s.contains("design")) {
            return Arrays.asList("UI/UX Design", "Product Design", "Figma Basics");
        }
        if (s.contains("web") || s.contains("code") || s.contains("dev")) {
            return Arrays.asList("HTML & CSS", "JavaScript", "React Basics");
        }
        if (s.contains("data")) {
            return Arrays.asList("Excel for Data", "Python Data Analysis", "SQL Fundamentals");
        }
        if (s.contains("language") || s.contains("english")) {
            return Arrays.asList("Spoken English", "Public Speaking", "Writing Basics");
        }
        // default: fuzzy filter from trending
        return TRENDING.stream()
                .filter(it -> it.toLowerCase(Locale.ROOT).contains(s))
                .collect(Collectors.collectingAndThen(Collectors.toList(), list -> {
                    if (list.isEmpty()) return TRENDING.subList(0, Math.min(3, TRENDING.size()));
                    return list;
                }));
    }
}
