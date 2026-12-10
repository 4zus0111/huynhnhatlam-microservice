package com.azus.room_service.service.impl;

import com.azus.room_service.dto.RoomRequest;
import com.azus.room_service.dto.RoomResponse;
import com.azus.room_service.entity.Room;
import com.azus.room_service.service.RoomService;
import com.azus.room_service.repository.RoomRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
@Transactional
public class RoomServiceImpl implements RoomService {

    private final RoomRepository roomRepository;

    // Convert Entity -> Response
    private RoomResponse toResponse(Room room) {
        return RoomResponse.builder()
                .id(room.getId())
                .roomNumber(room.getRoomNumber())
                .roomType(room.getRoomType())
                .capacity(room.getCapacity())
                .price(room.getPrice())
                .status(room.getStatus())
                .build();
    }

    // GET ALL
    @Override
    @Transactional(readOnly = true)
    public List<RoomResponse> getAllRooms() {
        return roomRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // GET BY ID
    @Override
    @Transactional(readOnly = true)
    public RoomResponse getRoomById(Long id) {
        Room room = roomRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy phòng: " + id));

        return toResponse(room);
    }

    // CREATE
    @Override
    public RoomResponse createRoom(RoomRequest request) {

        validate(request);

        if (roomRepository.existsByRoomNumber(request.getRoomNumber())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Số phòng đã tồn tại");
        }

        Room room = Room.builder()
                .roomNumber(request.getRoomNumber())
                .roomType(request.getRoomType())
                .capacity(request.getCapacity())
                .price(request.getPrice())
                .status(request.getStatus() == null || request.getStatus().isBlank() ? "AVAILABLE" : request.getStatus().trim())
                .build();

        return toResponse(roomRepository.save(room));
    }

    // UPDATE
    @Override
    public RoomResponse updateRoom(Long id, RoomRequest request) {

        validate(request);

        Room room = roomRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy phòng: " + id));

        boolean duplicate = roomRepository.existsByRoomNumber(
                request.getRoomNumber()
        );

        if (duplicate && !room.getRoomNumber().equals(request.getRoomNumber())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Số phòng đã tồn tại");
        }

        room.setRoomNumber(request.getRoomNumber());
        room.setRoomType(request.getRoomType());
        room.setCapacity(request.getCapacity());
        room.setPrice(request.getPrice());
        room.setStatus(request.getStatus());

        return toResponse(roomRepository.save(room));
    }

    // DELETE
    @Override
    public void deleteRoom(Long id) {

        Room room = roomRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy phòng: " + id));

        if ("OCCUPIED".equalsIgnoreCase(room.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Occupied rooms cannot be deleted");
        }

        roomRepository.delete(room);
    }

    @Override
    public RoomResponse updateStatus(Long id, String status) {
        if (!List.of("AVAILABLE", "OCCUPIED", "MAINTENANCE").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room status is invalid");
        }
        Room room = roomRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));
        room.setStatus(status);
        return toResponse(roomRepository.save(room));
    }

    private void validate(RoomRequest request) {
        if (request == null || request.getRoomNumber() == null || request.getRoomNumber().isBlank()
                || request.getRoomType() == null || request.getRoomType().isBlank()
                || request.getCapacity() == null || request.getCapacity() < 1
                || request.getPrice() == null || request.getPrice().signum() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Số phòng, loại phòng, sức chứa và giá phòng phải hợp lệ");
        }
    }
}
