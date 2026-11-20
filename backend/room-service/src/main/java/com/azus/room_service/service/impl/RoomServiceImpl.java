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
                        new RuntimeException("Room not found: " + id));

        return toResponse(room);
    }

    // CREATE
    @Override
    public RoomResponse createRoom(RoomRequest request) {

        if (roomRepository.existsByRoomNumber(request.getRoomNumber())) {
            throw new RuntimeException("Room number already exists!");
        }

        Room room = Room.builder()
                .roomNumber(request.getRoomNumber())
                .roomType(request.getRoomType())
                .capacity(request.getCapacity())
                .price(request.getPrice())
                .status(request.getStatus())
                .build();

        return toResponse(roomRepository.save(room));
    }

    // UPDATE
    @Override
    public RoomResponse updateRoom(Long id, RoomRequest request) {

        Room room = roomRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Room not found: " + id));

        boolean duplicate = roomRepository.existsByRoomNumber(
                request.getRoomNumber()
        );

        if (duplicate && !room.getRoomNumber().equals(request.getRoomNumber())) {
            throw new RuntimeException("Room number already exists!");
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
                        new RuntimeException("Room not found: " + id));

        roomRepository.delete(room);
    }
}