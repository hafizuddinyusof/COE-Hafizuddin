package com.example.demo;

import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/products")
@CrossOrigin(origins = "*")
public class ProductController {

    @Autowired
    private ProductRepository productRepository;

    @GetMapping
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product with ID " + id + " was not found in our catalog."));
        return ResponseEntity.ok(product);
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<byte[]> getProductImage(@PathVariable Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product with ID " + id + " was not found."));

        if (product.getImage() == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .body(product.getImage());
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Product> createProduct(
            @RequestParam("name") String name,
            @RequestParam("category") String category,
            @RequestParam("price") double price,
            @RequestParam("rating") double rating,
            @RequestParam(value = "stock", defaultValue = "0") Integer stock,
            @RequestParam(value = "image", required = false) MultipartFile imageFile) throws IOException {

        if (name == null || name.trim().isEmpty()) {
            throw new BadRequestException("Product name cannot be empty.");
        }
        if (price < 0) {
            throw new BadRequestException("Product price cannot be negative.");
        }

        Product product = new Product();
        product.setName(name.trim());
        product.setCategory(category != null ? category.trim() : "General");
        product.setPrice(price);
        product.setRating(rating);
        product.setStock(stock != null && stock >= 0 ? stock : 0);

        if (imageFile != null && !imageFile.isEmpty()) {
            product.setImage(imageFile.getBytes());
        }

        Product savedProduct = productRepository.save(product);
        return ResponseEntity.ok(savedProduct);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Product> updateProductMultipart(
            @PathVariable Long id,
            @RequestParam("name") String name,
            @RequestParam("category") String category,
            @RequestParam("price") double price,
            @RequestParam("rating") double rating,
            @RequestParam(value = "stock", defaultValue = "0") Integer stock,
            @RequestParam(value = "image", required = false) MultipartFile imageFile) throws IOException {

        if (name == null || name.trim().isEmpty()) {
            throw new BadRequestException("Product name cannot be empty.");
        }

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cannot update: Product with ID " + id + " was not found."));

        product.setName(name.trim());
        product.setCategory(category != null ? category.trim() : "General");
        product.setPrice(price);
        product.setRating(rating);
        product.setStock(stock != null && stock >= 0 ? stock : 0);

        if (imageFile != null && !imageFile.isEmpty()) {
            try {
                product.setImage(imageFile.getBytes());
            } catch (IOException e) {
                throw new BadRequestException("Failed to process uploaded product image.", e);
            }
        }

        Product updatedProduct = productRepository.save(product);
        return ResponseEntity.ok(updatedProduct);
    }

    @PutMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Product> updateProductJson(
            @PathVariable Long id, 
            @RequestBody Product productDetails) {

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cannot update: Product with ID " + id + " was not found."));

        if (productDetails.getName() != null && !productDetails.getName().trim().isEmpty()) {
            product.setName(productDetails.getName().trim());
        }
        if (productDetails.getCategory() != null) {
            product.setCategory(productDetails.getCategory());
        }
        product.setPrice(productDetails.getPrice());
        product.setRating(productDetails.getRating());
        product.setStock(productDetails.getStock());
        if (productDetails.getImage() != null && productDetails.getImage().length > 0) {
            product.setImage(productDetails.getImage());
        }

        Product updatedProduct = productRepository.save(product);
        return ResponseEntity.ok(updatedProduct);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id) {
        if (!productRepository.existsById(id)) {
            throw new ResourceNotFoundException("Cannot delete: Product with ID " + id + " does not exist.");
        }
        productRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
