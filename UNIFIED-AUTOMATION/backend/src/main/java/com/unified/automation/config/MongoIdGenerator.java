package com.unified.automation.config;

import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.mapping.event.AbstractMongoEventListener;
import org.springframework.data.mongodb.core.mapping.event.BeforeConvertEvent;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Component;

import java.lang.reflect.Field;
import java.lang.reflect.Method;

@Component
public class MongoIdGenerator extends AbstractMongoEventListener<Object> {

    private final MongoTemplate mongoTemplate;

    public MongoIdGenerator(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public void onBeforeConvert(BeforeConvertEvent<Object> event) {
        Object source = event.getSource();
        if (!source.getClass().isAnnotationPresent(org.springframework.data.mongodb.core.mapping.Document.class)) {
            return;
        }

        try {
            Field idField = findField(source.getClass(), "id");
            if (idField != null) {
                idField.setAccessible(true);
                Object currentId = idField.get(source);
                if (currentId != null) {
                    return;
                }
                Long nextId = nextId(source.getClass().getSimpleName());
                idField.set(source, nextId);
                return;
            }

            Method getter = source.getClass().getMethod("getId");
            if (getter.invoke(source) != null) {
                return;
            }

            Long nextId = nextId(source.getClass().getSimpleName());
            Method setter = source.getClass().getMethod("setId", Long.class);
            setter.invoke(source, nextId);
        } catch (Exception exception) {
            throw new IllegalStateException("Mongo document must expose a Long id field or getId/setId pair: " + source.getClass().getName(), exception);
        }
    }

    private Field findField(Class<?> clazz, String fieldName) {
        Class<?> current = clazz;
        while (current != null && current != Object.class) {
            try {
                return current.getDeclaredField(fieldName);
            } catch (NoSuchFieldException ignored) {
                current = current.getSuperclass();
            }
        }
        return null;
    }

    private Long nextId(String sequenceName) {
        Query query = Query.query(Criteria.where("_id").is(sequenceName));
        Update update = new Update().inc("value", 1L);
        MongoSequence sequence = mongoTemplate.findAndModify(
                query,
                update,
                org.springframework.data.mongodb.core.FindAndModifyOptions.options().upsert(true).returnNew(true),
                MongoSequence.class,
                "_sequences");
        if (sequence == null || sequence.value == null) {
            throw new IllegalStateException("Unable to allocate Mongo document id");
        }
        return sequence.value;
    }

    public static class MongoSequence {
        private Long value;

        public Long getValue() {
            return value;
        }

        public void setValue(Long value) {
            this.value = value;
        }
    }
}